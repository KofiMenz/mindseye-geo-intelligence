import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ZoneEvent } from '../../database/entities/zone-event.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { Visitor } from '../../database/entities/visitor.entity';
import { ParkingSession } from '../../database/entities/parking-session.entity';
import { Incident } from '../../database/entities/incident.entity';
import { EmergencyAlert } from '../../database/entities/emergency-alert.entity';
import { AttendanceRecord } from '../../database/entities/staff.entity';
import { FootfallQuery, ZoneAnalyticsQuery } from './analytics.dto';

/**
 * Footfall & crowd analytics. All figures are computed from real persisted
 * events (zone_events enter/exit/presence, positioning sightings, visitors,
 * parking, attendance, incidents). "AI" crowd risk is a transparent heuristic
 * over recent entry rates — no black-box scoring.
 */
@Injectable()
export class AnalyticsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(ZoneEvent) private readonly zoneEvents: Repository<ZoneEvent>,
    @InjectRepository(GeofenceZone) private readonly zones: Repository<GeofenceZone>,
    @InjectRepository(Visitor) private readonly visitors: Repository<Visitor>,
    @InjectRepository(ParkingSession) private readonly parkingSessions: Repository<ParkingSession>,
    @InjectRepository(Incident) private readonly incidents: Repository<Incident>,
    @InjectRepository(EmergencyAlert) private readonly alerts: Repository<EmergencyAlert>,
    @InjectRepository(AttendanceRecord) private readonly attendance: Repository<AttendanceRecord>,
  ) {}

  /** Entries/exits per zone per time bucket. */
  async footfall(orgId: string, q: FootfallQuery) {
    const bucket = q.bucket === 'day' ? 'day' : 'hour';
    const trunc = bucket === 'day' ? 'day' : 'hour';
    const params: unknown[] = [orgId];
    let where = 'z."orgId" = $1';
    if (q.facilityId) {
      params.push(q.facilityId);
      where += ` AND z."facilityId" = $${params.length}`;
    }
    if (q.from) {
      params.push(new Date(q.from));
      where += ` AND z."occurredAt" >= $${params.length}`;
    }
    if (q.to) {
      params.push(new Date(q.to));
      where += ` AND z."occurredAt" <= $${params.length}`;
    }
    return this.dataSource.query(
      `SELECT z."zoneId",
              zone.name AS "zoneName",
              zone."facilityId",
              date_trunc('${trunc}', z."occurredAt") AS bucket,
              COUNT(*) FILTER (WHERE z."eventType" = 'enter')::int    AS entries,
              COUNT(*) FILTER (WHERE z."eventType" = 'exit')::int     AS exits,
              COUNT(*) FILTER (WHERE z."eventType" = 'presence')::int AS presence_ticks,
              COUNT(DISTINCT z."subjectId")::int                       AS unique_subjects
       FROM zone_events z
       JOIN geofence_zones zone ON zone.id = z."zoneId"
       WHERE ${where}
       GROUP BY z."zoneId", zone.name, zone."facilityId", bucket
       ORDER BY bucket ASC, entries DESC`,
      params,
    );
  }

  /** Currently-inside subjects per zone (latest event per subject is 'enter'). */
  async currentCrowd(orgId: string, q: ZoneAnalyticsQuery) {
    const params: unknown[] = [orgId];
    let where = 'e."orgId" = $1';
    if (q.facilityId) {
      params.push(q.facilityId);
      where += ` AND e."facilityId" = $${params.length}`;
    }
    const rows = await this.dataSource.query(
      `WITH latest AS (
         SELECT DISTINCT ON (e."zoneId", e."subjectId")
                e."zoneId", e."subjectId", e."eventType"
         FROM zone_events e
         WHERE ${where}
         ORDER BY e."zoneId", e."subjectId", e."occurredAt" DESC
       )
       SELECT l."zoneId", zone.name AS "zoneName", zone."facilityId",
              COUNT(*)::int AS "currentOccupancy"
       FROM latest l
       JOIN geofence_zones zone ON zone.id = l."zoneId"
       WHERE l."eventType" = 'enter'
       GROUP BY l."zoneId", zone.name, zone."facilityId"
       ORDER BY "currentOccupancy" DESC`,
      params,
    );

    // Enrich with recent entry rate (last hour) + heuristic risk.
    const rateRows = await this.dataSource.query(
      `SELECT "zoneId", COUNT(*)::int AS entries_last_hour
       FROM zone_events
       WHERE "orgId" = $1 AND "eventType" = 'enter'
         AND "occurredAt" >= now() - interval '1 hour'
       GROUP BY "zoneId"`,
      [orgId],
    );
    const rateByZone = new Map<string, number>(
      rateRows.map((r: { zoneId: string; entries_last_hour: number }) => [
        r.zoneId,
        Number(r.entries_last_hour),
      ]),
    );

    return rows.map((r: Record<string, unknown>) => {
      const entries = rateByZone.get(r.zoneId as string) ?? 0;
      const risk =
        entries >= 120 ? 'critical' : entries >= 60 ? 'high' : entries >= 20 ? 'medium' : 'low';
      return { ...r, entriesLastHour: entries, crowdRisk: risk };
    });
  }

  /** Average dwell time (enter→exit pairs) per zone. */
  async dwellTimes(orgId: string, q: ZoneAnalyticsQuery) {
    const params: unknown[] = [orgId];
    let where = 'e."orgId" = $1';
    if (q.facilityId) {
      params.push(q.facilityId);
      where += ` AND e."facilityId" = $${params.length}`;
    }
    return this.dataSource.query(
      `WITH ordered AS (
         SELECT e."zoneId", e."subjectId", e."eventType", e."occurredAt",
                LEAD(e."eventType")   OVER w AS "nextType",
                LEAD(e."occurredAt")  OVER w AS "nextAt"
         FROM zone_events e
         WHERE ${where} AND e."eventType" IN ('enter','exit')
         WINDOW w AS (PARTITION BY e."zoneId", e."subjectId" ORDER BY e."occurredAt")
       )
       SELECT o."zoneId", zone.name AS "zoneName", zone."facilityId",
              COUNT(*)::int AS completed_visits,
              ROUND(AVG(EXTRACT(EPOCH FROM (o."nextAt" - o."occurredAt"))))::int AS avg_dwell_seconds
       FROM ordered o
       JOIN geofence_zones zone ON zone.id = o."zoneId"
       WHERE o."eventType" = 'enter' AND o."nextType" = 'exit'
       GROUP BY o."zoneId", zone.name, zone."facilityId"
       ORDER BY completed_visits DESC`,
      params,
    );
  }

  /** Operational summary cards for the dashboard. */
  async summary(orgId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 86_400_000);

    const [zoneEntriesToday, visitorsOnSite, activeParking, openIncidents, activeAlerts, staffIn] =
      await Promise.all([
        this.zoneEvents
          .createQueryBuilder('e')
          .where('e."orgId" = :orgId', { orgId })
          .andWhere('e."eventType" = :t', { t: 'enter' })
          .andWhere('e."occurredAt" >= :from AND e."occurredAt" < :to', { from: today, to: tomorrow })
          .getCount(),
        this.visitors.count({ where: { orgId, status: 'checked_in' as never } }),
        this.parkingSessions.count({ where: { orgId, status: 'active' as never } }),
        this.incidents.count({ where: { orgId, status: 'open' as never } }),
        this.alerts.count({ where: { orgId, status: 'active' as never } }),
        this.attendance
          .createQueryBuilder('a')
          .where('a."orgId" = :orgId', { orgId })
          .andWhere('a."checkedInAt" >= :from AND a."checkedInAt" < :to', { from: today, to: tomorrow })
          .andWhere('a."checkedOutAt" IS NULL')
          .getCount(),
      ]);

    const crowd = await this.currentCrowd(orgId, {});
    const totalInside = crowd.reduce(
      (sum: number, z: { currentOccupancy: number }) => sum + Number(z.currentOccupancy),
      0,
    );

    return {
      zoneEntriesToday,
      visitorsOnSite,
      activeParkingSessions: activeParking,
      openIncidents,
      activeAlerts,
      staffCurrentlyCheckedIn: staffIn,
      estimatedOccupancy: totalInside,
      zones: crowd,
    };
  }

  /** CSV export of footfall rows (analytics:export permission). */
  async exportFootfall(orgId: string, q: FootfallQuery): Promise<string> {
    const rows = (await this.footfall(orgId, q)) as Record<string, unknown>[];
    const header = 'bucket,zoneId,zoneName,facilityId,entries,exits,presence_ticks,unique_subjects';
    const lines = rows.map((r) =>
      [
        r.bucket ? new Date(r.bucket as string).toISOString() : '',
        r.zoneId,
        `"${String(r.zoneName ?? '').replace(/"/g, '""')}"`,
        r.facilityId,
        r.entries,
        r.exits,
        r.presence_ticks,
        r.unique_subjects,
      ].join(','),
    );
    return [header, ...lines].join('\n');
  }
}
