import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from '../../database/entities/tenant.entity';
import { FacilityEvent, Exhibitor } from '../../database/entities/facility-event.entity';
import { Facility } from '../../database/entities/facility.entity';
import { User } from '../../database/entities/user.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CreateEventDto,
  CreateExhibitorDto,
  CreateTenantDto,
  UpdateEventDto,
  UpdateExhibitorDto,
  UpdateTenantDto,
} from './commerce.dto';

@Injectable()
export class CommerceService {
  constructor(
    @InjectRepository(Tenant) private readonly tenants: Repository<Tenant>,
    @InjectRepository(FacilityEvent) private readonly events: Repository<FacilityEvent>,
    @InjectRepository(Exhibitor) private readonly exhibitors: Repository<Exhibitor>,
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  // ── Tenants ───────────────────────────────────────────────
  async createTenant(orgId: string, dto: CreateTenantDto) {
    await this.assertFacility(orgId, dto.facilityId);
    const tenant = this.tenants.create({
      orgId,
      facilityId: dto.facilityId,
      name: dto.name,
      unitNumber: dto.unitNumber ?? null,
      category: dto.category ?? 'other',
      status: 'pending',
      contactName: dto.contactName ?? null,
      contactPhone: dto.contactPhone ?? null,
      contactEmail: dto.contactEmail ?? null,
      spaceId: dto.spaceId ?? null,
      leaseStart: dto.leaseStart ?? null,
      leaseEnd: dto.leaseEnd ?? null,
      monthlyRent: dto.monthlyRent ?? null,
      currency: dto.currency ?? 'GHS',
      notes: dto.notes ?? null,
    });
    return this.tenants.save(tenant);
  }

  findTenants(orgId: string, filters: { facilityId?: string; status?: string; category?: string; q?: string }) {
    const qb = this.tenants
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.facility', 'facility')
      .leftJoinAndSelect('t.space', 'space')
      .where('t."orgId" = :orgId', { orgId })
      .orderBy('t.name', 'ASC');
    if (filters.facilityId) qb.andWhere('t."facilityId" = :fid', { fid: filters.facilityId });
    if (filters.status) qb.andWhere('t.status = :st', { st: filters.status });
    if (filters.category) qb.andWhere('t.category = :cat', { cat: filters.category });
    if (filters.q) {
      qb.andWhere('(t.name ILIKE :q OR t."unitNumber" ILIKE :q)', { q: `%${filters.q}%` });
    }
    return qb.getMany();
  }

  async findTenant(orgId: string, id: string) {
    const tenant = await this.tenants.findOne({
      where: { id, orgId },
      relations: { facility: true, space: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async updateTenant(orgId: string, id: string, dto: UpdateTenantDto) {
    const tenant = await this.findTenant(orgId, id);
    Object.assign(tenant, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.unitNumber !== undefined ? { unitNumber: dto.unitNumber || null } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.contactName !== undefined ? { contactName: dto.contactName || null } : {}),
      ...(dto.contactPhone !== undefined ? { contactPhone: dto.contactPhone || null } : {}),
      ...(dto.contactEmail !== undefined ? { contactEmail: dto.contactEmail || null } : {}),
      ...(dto.spaceId !== undefined ? { spaceId: dto.spaceId } : {}),
      ...(dto.leaseStart !== undefined ? { leaseStart: dto.leaseStart } : {}),
      ...(dto.leaseEnd !== undefined ? { leaseEnd: dto.leaseEnd } : {}),
      ...(dto.monthlyRent !== undefined ? { monthlyRent: dto.monthlyRent } : {}),
      ...(dto.notes !== undefined ? { notes: dto.notes || null } : {}),
    });
    return this.tenants.save(tenant);
  }

  // ── Facility events / exhibitions ─────────────────────────
  async createEvent(orgId: string, actor: AuthenticatedUser, dto: CreateEventDto) {
    await this.assertFacility(orgId, dto.facilityId);
    if (new Date(dto.endAt) <= new Date(dto.startAt)) {
      throw new BadRequestException('endAt must be after startAt');
    }
    const event = this.events.create({
      orgId,
      facilityId: dto.facilityId,
      title: dto.title,
      type: dto.type ?? 'other',
      status: 'draft',
      description: dto.description ?? null,
      venue: dto.venue ?? null,
      startAt: new Date(dto.startAt),
      endAt: new Date(dto.endAt),
      expectedVisitors: dto.expectedVisitors ?? null,
      organizerName: dto.organizerName ?? null,
      createdByUserId: actor.id,
    });
    return this.events.save(event);
  }

  findEvents(orgId: string, filters: { facilityId?: string; status?: string; type?: string; upcoming?: boolean }) {
    const qb = this.events
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.facility', 'facility')
      .leftJoinAndSelect('e.createdBy', 'createdBy')
      .where('e."orgId" = :orgId', { orgId })
      .orderBy('e."startAt"', 'ASC');
    if (filters.facilityId) qb.andWhere('e."facilityId" = :fid', { fid: filters.facilityId });
    if (filters.status) qb.andWhere('e.status = :st', { st: filters.status });
    if (filters.type) qb.andWhere('e.type = :ty', { ty: filters.type });
    if (filters.upcoming) qb.andWhere('e."endAt" >= :now', { now: new Date() });
    return qb.getMany();
  }

  async findEvent(orgId: string, id: string) {
    const event = await this.events.findOne({
      where: { id, orgId },
      relations: { facility: true, createdBy: true },
    });
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async updateEvent(orgId: string, id: string, dto: UpdateEventDto) {
    const event = await this.findEvent(orgId, id);
    const startAt = dto.startAt ? new Date(dto.startAt) : event.startAt;
    const endAt = dto.endAt ? new Date(dto.endAt) : event.endAt;
    if (endAt <= startAt) throw new BadRequestException('endAt must be after startAt');
    Object.assign(event, {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.type !== undefined ? { type: dto.type } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.description !== undefined ? { description: dto.description || null } : {}),
      ...(dto.venue !== undefined ? { venue: dto.venue || null } : {}),
      ...(dto.expectedVisitors !== undefined ? { expectedVisitors: dto.expectedVisitors } : {}),
      ...(dto.organizerName !== undefined ? { organizerName: dto.organizerName || null } : {}),
      startAt,
      endAt,
    });
    return this.events.save(event);
  }

  // ── Exhibitors ────────────────────────────────────────────
  async addExhibitor(orgId: string, eventId: string, dto: CreateExhibitorDto) {
    await this.findEvent(orgId, eventId);
    if (dto.tenantId) {
      const tenant = await this.tenants.findOne({ where: { id: dto.tenantId, orgId } });
      if (!tenant) throw new NotFoundException('Tenant not found');
    }
    const exhibitor = this.exhibitors.create({
      orgId,
      eventId,
      tenantId: dto.tenantId ?? null,
      name: dto.name,
      boothNumber: dto.boothNumber ?? null,
      category: dto.category ?? 'other',
      status: 'applied',
      contactName: dto.contactName ?? null,
      contactPhone: dto.contactPhone ?? null,
      contactEmail: dto.contactEmail ?? null,
    });
    return this.exhibitors.save(exhibitor);
  }

  findExhibitors(orgId: string, eventId: string) {
    return this.exhibitors.find({
      where: { orgId, eventId },
      relations: { tenant: true },
      order: { boothNumber: 'ASC' },
      take: 500,
    });
  }

  async updateExhibitor(orgId: string, eventId: string, id: string, dto: UpdateExhibitorDto) {
    const exhibitor = await this.exhibitors.findOne({ where: { id, orgId, eventId } });
    if (!exhibitor) throw new NotFoundException('Exhibitor not found');
    Object.assign(exhibitor, {
      ...(dto.boothNumber !== undefined ? { boothNumber: dto.boothNumber || null } : {}),
      ...(dto.category !== undefined ? { category: dto.category || 'other' } : {}),
      ...(dto.status !== undefined ? { status: dto.status as Exhibitor['status'] } : {}),
      ...(dto.contactName !== undefined ? { contactName: dto.contactName || null } : {}),
      ...(dto.contactPhone !== undefined ? { contactPhone: dto.contactPhone || null } : {}),
      ...(dto.contactEmail !== undefined ? { contactEmail: dto.contactEmail || null } : {}),
    });
    return this.exhibitors.save(exhibitor);
  }

  private async assertFacility(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({ where: { id: facilityId, orgId } });
    if (!facility) throw new NotFoundException('Facility not found');
    return facility;
  }
}
