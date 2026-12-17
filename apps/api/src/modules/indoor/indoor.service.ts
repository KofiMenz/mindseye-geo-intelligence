import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { In, Repository } from 'typeorm';
import { PositioningBeacon } from '../../database/entities/positioning-beacon.entity';
import { PositioningEvent } from '../../database/entities/positioning-event.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { Facility } from '../../database/entities/facility.entity';
import { QUEUE_NAMES } from '../../queue/queue.module';
import {
  CreateBeaconDto,
  PositioningReportDto,
  QrCheckInDto,
  UpdateBeaconDto,
} from './indoor.dto';
import type { GeofenceEvaluateJob } from '../../workers/geofence.processor';

export interface IndoorJob {
  orgId: string;
  subjectId: string;
  facilityId: string;
  zoneIds: string[];
  sightingCount: number;
}

@Injectable()
export class IndoorService {
  constructor(
    @InjectRepository(PositioningBeacon)
    private readonly beacons: Repository<PositioningBeacon>,
    @InjectRepository(PositioningEvent)
    private readonly sightings: Repository<PositioningEvent>,
    @InjectRepository(GeofenceZone)
    private readonly zones: Repository<GeofenceZone>,
    @InjectRepository(Facility)
    private readonly facilities: Repository<Facility>,
    @InjectQueue(QUEUE_NAMES.GEOFENCE_EVENTS)
    private readonly queue: Queue<GeofenceEvaluateJob | IndoorJob>,
  ) {}

  // ── Beacon registry ───────────────────────────────────────
  findBeacons(orgId: string, facilityId: string) {
    return this.beacons.find({
      where: { orgId, facilityId },
      order: { createdAt: 'ASC' },
    });
  }

  async createBeacon(orgId: string, facilityId: string, dto: CreateBeaconDto) {
    await this.assertFacility(orgId, facilityId);
    const dup = await this.beacons.findOne({
      where: { orgId, ref: dto.ref },
    });
    if (dup) throw new BadRequestException('Beacon ref already registered');
    return this.beacons.save(
      this.beacons.create({ ...dto, orgId, facilityId }),
    );
  }

  async updateBeacon(orgId: string, id: string, dto: UpdateBeaconDto) {
    const beacon = await this.beacons.findOne({ where: { id, orgId } });
    if (!beacon) throw new NotFoundException('Beacon not found');
    Object.assign(beacon, dto);
    return this.beacons.save(beacon);
  }

  async deleteBeacon(orgId: string, id: string) {
    const beacon = await this.beacons.findOne({ where: { id, orgId } });
    if (!beacon) throw new NotFoundException('Beacon not found');
    await this.beacons.remove(beacon);
    return { success: true };
  }

  // ── Ingestion ─────────────────────────────────────────────
  /**
   * Accept a batch of beacon sightings (BLE/Wi-Fi/UWB scans or QR scans),
   * persist them, resolve matched indoor geofence zones by anchorRef and
   * enqueue presence evaluation.
   */
  async report(orgId: string, dto: PositioningReportDto) {
    await this.assertFacility(orgId, dto.facilityId);
    if (!dto.sightings.length) {
      throw new BadRequestException('At least one sighting is required');
    }

    const refs = [...new Set(dto.sightings.map((s) => s.ref))];
    const matchedBeacons = await this.beacons.find({
      where: { orgId, facilityId: dto.facilityId, ref: In(refs), isActive: true },
    });
    const beaconByRef = new Map(matchedBeacons.map((b) => [b.ref, b]));

    // Persist raw sightings for known beacons only (unknown refs are ignored
    // for privacy — we do not log arbitrary scanned identifiers).
    const eventRows = dto.sightings
      .filter((s) => beaconByRef.has(s.ref))
      .map((s) =>
        this.sightings.create({
          orgId,
          facilityId: dto.facilityId,
          beaconId: beaconByRef.get(s.ref)!.id,
          subjectId: dto.subjectId,
          rssi: s.rssi ?? null,
          observedAt: new Date(),
        }),
      );
    if (eventRows.length) await this.sightings.save(eventRows);

    // Resolve zones anchored to the sighted refs.
    const zones = await this.zones.find({
      where: {
        orgId,
        facilityId: dto.facilityId,
        isActive: true,
        anchorRef: In(refs),
      },
    });
    const zoneIds = [...new Set(zones.map((z) => z.id))];

    if (zoneIds.length) {
      const job: IndoorJob = {
        orgId,
        subjectId: dto.subjectId,
        facilityId: dto.facilityId,
        zoneIds,
        sightingCount: eventRows.length,
      };
      await this.queue.add('indoor', job);
    }

    return {
      accepted: eventRows.length,
      unknownRefs: refs.length - beaconByRef.size,
      matchedZones: zoneIds.length,
      queued: zoneIds.length > 0,
    };
  }

  /** QR check-in: resolve a printed QR payload to its anchored zone. */
  async qrCheckIn(orgId: string, dto: QrCheckInDto) {
    const zones = await this.zones.find({
      where: {
        orgId,
        isActive: true,
        anchorRef: dto.qrPayload,
        zoneType: In(['indoor_qr', 'mixed']),
      },
    });
    if (!zones.length) {
      throw new NotFoundException('Unknown QR code');
    }
    const zone = zones[0];
    const subjectId = dto.subjectId ?? 'anonymous';
    await this.queue.add('indoor', {
      orgId,
      subjectId,
      facilityId: zone.facilityId,
      zoneIds: [zone.id],
      sightingCount: 1,
    } satisfies IndoorJob);
    return {
      zoneId: zone.id,
      zoneName: zone.name,
      facilityId: zone.facilityId,
      checkedIn: true,
    };
  }

  recentSightings(orgId: string, facilityId?: string, take = 100) {
    return this.sightings.find({
      where: facilityId ? { orgId, facilityId } : { orgId },
      order: { observedAt: 'DESC' },
      take: Math.min(take, 500),
      relations: { beacon: true },
    });
  }

  private async assertFacility(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({
      where: { id: facilityId, orgId },
    });
    if (!facility) throw new NotFoundException('Facility not found');
    return facility;
  }
}
