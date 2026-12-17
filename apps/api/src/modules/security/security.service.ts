import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Incident, IncidentNote } from '../../database/entities/incident.entity';
import { EmergencyAlert } from '../../database/entities/emergency-alert.entity';
import { Facility } from '../../database/entities/facility.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { User } from '../../database/entities/user.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { EventsGateway } from '../../events/events.gateway';
import {
  AddNoteDto,
  CreateAlertDto,
  CreateIncidentDto,
  ResolveAlertDto,
  UpdateIncidentDto,
} from './security.dto';

@Injectable()
export class SecurityService {
  constructor(
    @InjectRepository(Incident) private readonly incidents: Repository<Incident>,
    @InjectRepository(IncidentNote) private readonly notes: Repository<IncidentNote>,
    @InjectRepository(EmergencyAlert) private readonly alerts: Repository<EmergencyAlert>,
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
    @InjectRepository(GeofenceZone) private readonly zones: Repository<GeofenceZone>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly gateway: EventsGateway,
  ) {}

  // ── Incidents ─────────────────────────────────────────────
  async createIncident(orgId: string, actor: AuthenticatedUser, dto: CreateIncidentDto) {
    await this.assertFacility(orgId, dto.facilityId);
    if (dto.zoneId) await this.assertZone(orgId, dto.zoneId);
    const incident = this.incidents.create({
      orgId,
      facilityId: dto.facilityId,
      zoneId: dto.zoneId ?? null,
      reportedByUserId: actor.id,
      type: dto.type,
      severity: dto.severity ?? 'medium',
      status: 'open',
      title: dto.title,
      description: dto.description ?? null,
      latitude: dto.latitude ?? null,
      longitude: dto.longitude ?? null,
      locationLabel: dto.locationLabel ?? null,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(),
      subjectRef: dto.subjectRef ?? null,
    });
    const saved = await this.incidents.save(incident);
    this.gateway.broadcast(orgId, 'incident.created', saved);
    return saved;
  }

  /** Automated incident raised by the geofence pipeline (restricted zone entry). */
  async raiseSystemIncident(
    orgId: string,
    params: {
      facilityId: string;
      zoneId: string;
      subjectRef: string;
      restrictedLevel: string;
      restrictionNote?: string | null;
      latitude?: number;
      longitude?: number;
    },
  ) {
    const incident = this.incidents.create({
      orgId,
      facilityId: params.facilityId,
      zoneId: params.zoneId,
      reportedByUserId: null,
      subjectRef: params.subjectRef,
      type: 'restricted_access',
      severity: 'high',
      status: 'open',
      title: `Restricted zone entry — ${params.restrictedLevel}`,
      description:
        params.restrictionNote ??
        `Subject entered a zone restricted at level "${params.restrictedLevel}".`,
      latitude: params.latitude ?? null,
      longitude: params.longitude ?? null,
      occurredAt: new Date(),
    });
    const saved = await this.incidents.save(incident);
    this.gateway.broadcast(orgId, 'incident.created', saved);
    return saved;
  }

  findIncidents(
    orgId: string,
    filters: {
      facilityId?: string;
      status?: string;
      severity?: string;
      type?: string;
      take?: number;
    },
  ) {
    const qb = this.incidents
      .createQueryBuilder('i')
      .leftJoinAndSelect('i.facility', 'facility')
      .leftJoinAndSelect('i.zone', 'zone')
      .leftJoinAndSelect('i.reportedBy', 'reportedBy')
      .where('i."orgId" = :orgId', { orgId })
      .orderBy('i."createdAt"', 'DESC');
    if (filters.facilityId) qb.andWhere('i."facilityId" = :fid', { fid: filters.facilityId });
    if (filters.status) qb.andWhere('i.status = :st', { st: filters.status });
    if (filters.severity) qb.andWhere('i.severity = :sv', { sv: filters.severity });
    if (filters.type) qb.andWhere('i.type = :ty', { ty: filters.type });
    return qb.getMany().then((rows) => rows.slice(0, Math.min(filters.take ?? 100, 500)));
  }

  async findIncident(orgId: string, id: string) {
    const incident = await this.incidents.findOne({
      where: { id, orgId },
      relations: { facility: true, zone: true, reportedBy: true },
    });
    if (!incident) throw new NotFoundException('Incident not found');
    const notes = await this.notes.find({
      where: { orgId, incidentId: id },
      relations: { author: true },
      order: { createdAt: 'ASC' },
    });
    return { ...incident, notes };
  }

  async updateIncident(orgId: string, id: string, actor: AuthenticatedUser, dto: UpdateIncidentDto) {
    const incident = await this.incidents.findOne({ where: { id, orgId } });
    if (!incident) throw new NotFoundException('Incident not found');

    const now = new Date();
    const patch: Partial<Incident> = {
      ...(dto.type !== undefined ? { type: dto.type } : {}),
      ...(dto.severity !== undefined ? { severity: dto.severity } : {}),
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description || null } : {}),
      ...(dto.locationLabel !== undefined ? { locationLabel: dto.locationLabel || null } : {}),
      ...(dto.resolution !== undefined ? { resolution: dto.resolution || null } : {}),
    };

    if (dto.status !== undefined && dto.status !== incident.status) {
      patch.status = dto.status;
      if (dto.status === 'acknowledged' && !incident.acknowledgedAt) {
        patch.acknowledgedAt = now;
        patch.acknowledgedByUserId = actor.id;
      }
      if ((dto.status === 'resolved' || dto.status === 'closed') && !incident.resolvedAt) {
        patch.resolvedAt = now;
        patch.resolvedByUserId = actor.id;
      }
    }

    Object.assign(incident, patch);
    const saved = await this.incidents.save(incident);
    this.gateway.broadcast(orgId, 'incident.updated', saved);
    return saved;
  }

  async addNote(orgId: string, id: string, actor: AuthenticatedUser, dto: AddNoteDto) {
    const incident = await this.incidents.findOne({ where: { id, orgId } });
    if (!incident) throw new NotFoundException('Incident not found');
    return this.notes.save(
      this.notes.create({
        orgId,
        incidentId: id,
        authorUserId: actor.id,
        body: dto.body,
      }),
    );
  }

  // ── Emergency alerts ──────────────────────────────────────
  async triggerAlert(orgId: string, actor: AuthenticatedUser, dto: CreateAlertDto) {
    if (dto.facilityId) await this.assertFacility(orgId, dto.facilityId);
    if (dto.zoneId) await this.assertZone(orgId, dto.zoneId);
    const alert = this.alerts.create({
      orgId,
      facilityId: dto.facilityId ?? null,
      zoneId: dto.zoneId ?? null,
      triggeredByUserId: actor.id,
      type: dto.type,
      severity: dto.severity ?? 'urgent',
      status: 'active',
      title: dto.title,
      message: dto.message,
    });
    const saved = await this.alerts.save(alert);
    this.gateway.broadcast(orgId, 'alert.triggered', saved);
    return saved;
  }

  findAlerts(orgId: string, filters: { facilityId?: string; status?: string; active?: boolean }) {
    const qb = this.alerts
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.facility', 'facility')
      .leftJoinAndSelect('a.zone', 'zone')
      .leftJoinAndSelect('a.triggeredBy', 'triggeredBy')
      .where('a."orgId" = :orgId', { orgId })
      .orderBy('a."createdAt"', 'DESC');
    if (filters.facilityId) qb.andWhere('a."facilityId" = :fid', { fid: filters.facilityId });
    if (filters.status) qb.andWhere('a.status = :st', { st: filters.status });
    if (filters.active) qb.andWhere("a.status = 'active'");
    return qb.getMany();
  }

  async resolveAlert(orgId: string, id: string, actor: AuthenticatedUser, dto: ResolveAlertDto) {
    const alert = await this.alerts.findOne({ where: { id, orgId } });
    if (!alert) throw new NotFoundException('Alert not found');
    if (alert.status !== 'active') throw new BadRequestException('Alert is not active');
    alert.status = 'resolved';
    alert.resolvedAt = new Date();
    alert.resolvedByUserId = actor.id;
    const saved = await this.alerts.save(alert);
    this.gateway.broadcast(orgId, 'alert.resolved', { ...saved, note: dto.note ?? null });
    return saved;
  }

  private async assertFacility(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({ where: { id: facilityId, orgId } });
    if (!facility) throw new NotFoundException('Facility not found');
    return facility;
  }

  private async assertZone(orgId: string, zoneId: string) {
    const zone = await this.zones.findOne({ where: { id: zoneId, orgId } });
    if (!zone) throw new NotFoundException('Zone not found');
    return zone;
  }
}
