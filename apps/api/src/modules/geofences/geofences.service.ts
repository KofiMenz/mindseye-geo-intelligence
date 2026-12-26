import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { ZoneEvent } from '../../database/entities/zone-event.entity';
import { Facility } from '../../database/entities/facility.entity';
import { CreateGeofenceZoneDto, EvaluatePointDto, UpdateGeofenceZoneDto } from './geofences.dto';
import { BillingService } from '../billing/billing.service';

interface ZoneHit {
  zoneId: string;
  zoneName: string;
  facilityId: string;
  distanceMeters: number | null;
  eventType: 'enter' | 'presence';
}

@Injectable()
export class GeofencesService {
  constructor(
    @InjectRepository(GeofenceZone)
    private readonly zones: Repository<GeofenceZone>,
    @InjectRepository(ZoneEvent)
    private readonly events: Repository<ZoneEvent>,
    @InjectRepository(Facility)
    private readonly facilities: Repository<Facility>,
    private readonly billing: BillingService,
  ) {}

  // ── CRUD ──────────────────────────────────────────────────
  findAll(orgId: string, facilityId?: string) {
    return this.zones.find({
      where: facilityId ? { orgId, facilityId } : { orgId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(orgId: string, id: string) {
    const zone = await this.zones.findOne({ where: { id, orgId } });
    if (!zone) throw new NotFoundException('Geofence zone not found');
    return zone;
  }

  async create(orgId: string, facilityId: string, dto: CreateGeofenceZoneDto) {
    const facility = await this.facilities.findOne({
      where: { id: facilityId, orgId },
    });
    if (!facility) throw new NotFoundException('Facility not found');
    this.validateGeometry(dto);
    await this.billing.assertCapacity(orgId, 'zones');
    return this.zones.save(
      this.zones.create({ ...dto, orgId, facilityId }),
    );
  }

  async update(orgId: string, id: string, dto: UpdateGeofenceZoneDto) {
    const zone = await this.findOne(orgId, id);
    this.validateGeometry(dto);
    Object.assign(zone, dto);
    return this.zones.save(zone);
  }

  async remove(orgId: string, id: string) {
    const zone = await this.findOne(orgId, id);
    await this.zones.remove(zone);
    return { success: true };
  }

  private validateGeometry(dto: Partial<CreateGeofenceZoneDto>) {
    const hasRadius =
      dto.centerLatitude != null &&
      dto.centerLongitude != null &&
      dto.radiusMeters != null;
    const hasPolygon = dto.polygonGeoJson != null;
    const isOutdoor =
      dto.zoneType === 'outdoor_gps' || dto.zoneType === 'mixed';

    if (isOutdoor && !hasRadius && !hasPolygon) {
      throw new BadRequestException(
        'Outdoor zones require centerLatitude/centerLongitude/radiusMeters or polygonGeoJson',
      );
    }
    if (hasRadius && (dto.radiusMeters ?? 0) > 50000) {
      throw new BadRequestException('Radius cannot exceed 50 km');
    }
  }

  // ── Evaluation (PostGIS-backed) ───────────────────────────
  /**
   * Evaluate a GPS point against all active outdoor zones of the org.
   * Uses PostGIS ST_DWithin for circular zones and ST_Contains on
   * polygonGeoJson for complex outdoor zones.
   */
  async evaluatePoint(orgId: string, point: EvaluatePointDto): Promise<ZoneHit[]> {
    const params: unknown[] = [orgId, point.latitude, point.longitude];
    if (point.facilityId) params.push(point.facilityId);

    const rows = await this.zones.query(
      `
      SELECT z.id AS "zoneId", z.name AS "zoneName", z."facilityId",
             CASE WHEN z."centerLatitude" IS NOT NULL AND z."centerLongitude" IS NOT NULL
                  THEN ST_Distance(
                    ST_SetSRID(ST_MakePoint($3, $2), 4326)::geography,
                    ST_SetSRID(ST_MakePoint(z."centerLongitude", z."centerLatitude"), 4326)::geography
                  )
                  ELSE NULL END AS "distanceMeters"
      FROM geofence_zones z
      WHERE z."orgId" = $1
        AND z."isActive" = true
        ${point.facilityId ? 'AND z."facilityId" = $4' : ''}
        AND (
          (
            z."centerLatitude" IS NOT NULL
            AND z."centerLongitude" IS NOT NULL
            AND z."radiusMeters" IS NOT NULL
            AND ST_DWithin(
              ST_SetSRID(ST_MakePoint($3, $2), 4326)::geography,
              ST_SetSRID(ST_MakePoint(z."centerLongitude", z."centerLatitude"), 4326)::geography,
              z."radiusMeters"
            )
          )
          OR (
            z."polygonGeoJson" IS NOT NULL
            AND ST_Contains(
              ST_SetSRID(ST_GeomFromGeoJSON(z."polygonGeoJson"::text), 4326),
              ST_SetSRID(ST_MakePoint($3, $2), 4326)
            )
          )
        )
      `,
      params,
    );

    return (rows as Array<Record<string, unknown>>).map((r) => ({
      zoneId: r.zoneId as string,
      zoneName: r.zoneName as string,
      facilityId: r.facilityId as string,
      distanceMeters:
        r.distanceMeters == null ? null : Number(r.distanceMeters),
      eventType: 'enter' as const,
    }));
  }

  /** Evaluate a batch of points; used by the mobile SDK sync endpoint. */
  async evaluateBatch(orgId: string, points: EvaluatePointDto[]) {
    const results = await Promise.all(
      points.map(async (p) => ({
        subjectId: p.subjectId ?? null,
        latitude: p.latitude,
        longitude: p.longitude,
        zones: await this.evaluatePoint(orgId, p),
      })),
    );
    return results;
  }

  // ── Zone events ───────────────────────────────────────────
  findEvents(orgId: string, filters: { zoneId?: string; facilityId?: string; take?: number }) {
    const qb = this.events
      .createQueryBuilder('e')
      .where('e."orgId" = :orgId', { orgId })
      .orderBy('e."occurredAt"', 'DESC')
      .take(Math.min(filters.take ?? 100, 500));
    if (filters.zoneId) qb.andWhere('e."zoneId" = :zoneId', { zoneId: filters.zoneId });
    if (filters.facilityId) qb.andWhere('e."facilityId" = :facilityId', { facilityId: filters.facilityId });
    return qb.getMany();
  }

  async recordPresence(orgId: string, point: EvaluatePointDto, zoneId: string, eventType: 'enter' | 'presence' = 'presence') {
    const zone = await this.zones.findOne({ where: { id: zoneId, orgId } });
    if (!zone) throw new NotFoundException('Zone not found');
    return this.events.save(
      this.events.create({
        orgId,
        facilityId: zone.facilityId,
        zoneId: zone.id,
        subjectId: point.subjectId ?? 'anonymous',
        eventType,
        latitude: point.latitude,
        longitude: point.longitude,
        occurredAt: new Date(),
      }),
    );
  }
}
