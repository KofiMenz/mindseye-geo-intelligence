import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Job } from 'bullmq';
import { Repository } from 'typeorm';
import { QUEUE_NAMES } from '../queue/queue.module';
import { GeofencesService } from '../modules/geofences/geofences.service';
import { ZoneEvent } from '../database/entities/zone-event.entity';
import { GeofenceZone } from '../database/entities/geofence-zone.entity';
import { PresenceService } from '../presence/presence.service';
import { EventsGateway } from '../events/events.gateway';
import { SecurityService } from '../modules/security/security.service';
import { EvaluatePointDto } from '../modules/geofences/geofences.dto';
import type { IndoorJob } from '../modules/indoor/indoor.service';

export interface GeofenceEvaluateJob {
  orgId: string;
  points: EvaluatePointDto[];
}

/**
 * Consumes batched GPS fixes, evaluates them against PostGIS-backed zones,
 * detects enter/exit transitions via Redis presence state, persists
 * ZoneEvents and pushes them to the org's WebSocket room.
 */
@Processor(QUEUE_NAMES.GEOFENCE_EVENTS)
export class GeofenceProcessor extends WorkerHost {
  private readonly logger = new Logger(GeofenceProcessor.name);

  constructor(
    private readonly geofences: GeofencesService,
    private readonly presence: PresenceService,
    private readonly gateway: EventsGateway,
    @InjectRepository(ZoneEvent)
    private readonly zoneEvents: Repository<ZoneEvent>,
    @InjectRepository(GeofenceZone)
    private readonly zones: Repository<GeofenceZone>,
    private readonly security: SecurityService,
  ) {
    super();
  }

  async process(
    job: Job<GeofenceEvaluateJob | IndoorJob>,
  ): Promise<void> {
    if (job.name === 'indoor') {
      await this.handleIndoor(job.data as IndoorJob);
      return;
    }
    const { orgId, points } = job.data as GeofenceEvaluateJob;
    for (const point of points) {
      try {
        await this.handlePoint(orgId, point);
      } catch (err) {
        this.logger.error(
          `Failed to process point for subject ${point.subjectId}`,
          err instanceof Error ? err.stack : String(err),
        );
      }
    }
  }

  /**
   * Indoor positioning: a set of beacon/QR sightings resolved to anchored
   * zones upstream. Runs the same presence state machine so enter/exit
   * semantics match the outdoor pipeline.
   */
  private async handleIndoor(job: IndoorJob) {
    const { orgId, subjectId, facilityId, zoneIds } = job;
    const { entered, exited } = await this.presence.transition(
      orgId,
      `indoor:${subjectId}`,
      zoneIds,
    );

    const records: Partial<ZoneEvent>[] = [];
    const push = (zoneId: string, eventType: 'enter' | 'exit' | 'presence') =>
      records.push({
        orgId,
        facilityId,
        zoneId,
        subjectId: `indoor:${subjectId}`,
        eventType,
        occurredAt: new Date(),
      });

    for (const z of entered) push(z, 'enter');
    for (const z of exited) push(z, 'exit');
    for (const z of zoneIds) {
      if (!entered.includes(z)) push(z, 'presence');
    }
    if (!records.length) return;

    const saved = await this.zoneEvents.save(
      records.map((r) => this.zoneEvents.create(r as ZoneEvent)),
    );
    for (const event of saved) {
      this.gateway.broadcast(orgId, 'zone.event', event);
    }
  }

  private async handlePoint(orgId: string, point: EvaluatePointDto) {
    const subjectId = point.subjectId ?? 'anonymous';
    const hits = await this.geofences.evaluatePoint(orgId, point);
    const nextZoneIds = hits.map((h) => h.zoneId);

    const { entered, exited } = await this.presence.transition(
      orgId,
      subjectId,
      nextZoneIds,
    );

    const records: Partial<ZoneEvent>[] = [];

    for (const zoneId of entered) {
      records.push({
        orgId,
        zoneId,
        subjectId,
        eventType: 'enter',
        latitude: point.latitude,
        longitude: point.longitude,
        occurredAt: new Date(),
      });
    }
    for (const zoneId of exited) {
      records.push({
        orgId,
        zoneId,
        subjectId,
        eventType: 'exit',
        latitude: point.latitude,
        longitude: point.longitude,
        occurredAt: new Date(),
      });
    }
    // Record presence for zones still containing the subject (throttled by job cadence)
    for (const zoneId of nextZoneIds) {
      if (!entered.includes(zoneId)) {
        records.push({
          orgId,
          zoneId,
          subjectId,
          eventType: 'presence',
          latitude: point.latitude,
          longitude: point.longitude,
          occurredAt: new Date(),
        });
      }
    }

    if (!records.length) return;

    // facilityId is required on ZoneEvent — resolve from zone
    const zoneIds = [...new Set(records.map((r) => r.zoneId!))];
    const zoneRows = await this.zones.find({
      where: zoneIds.map((id) => ({ id, orgId })),
      select: ['id', 'facilityId'],
    });
    const facilityByZone = new Map(zoneRows.map((z) => [z.id, z.facilityId]));

    const saved = await this.zoneEvents.save(
      records.map((r) =>
        this.zoneEvents.create({
          ...r,
          facilityId: facilityByZone.get(r.zoneId!)!,
        }),
      ),
    );

    for (const event of saved) {
      this.gateway.broadcast(orgId, 'zone.event', event);
    }

    // Restricted zones: every fresh entry raises a security incident.
    if (entered.length) {
      const restricted = await this.zones.find({
        where: entered.map((id) => ({ id, orgId })),
        select: ['id', 'facilityId', 'restrictedLevel', 'restrictionNote'],
      });
      for (const z of restricted) {
        if (!z.restrictedLevel) continue;
        await this.security.raiseSystemIncident(orgId, {
          facilityId: z.facilityId,
          zoneId: z.id,
          subjectRef: subjectId,
          restrictedLevel: z.restrictedLevel,
          restrictionNote: z.restrictionNote,
          latitude: point.latitude,
          longitude: point.longitude,
        });
      }
    }
  }
}
