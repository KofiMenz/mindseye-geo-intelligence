import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { Visitor, VISITOR_STATUSES } from '../../database/entities/visitor.entity';
import { Facility } from '../../database/entities/facility.entity';
import { User } from '../../database/entities/user.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CheckInDto,
  CreateVisitorDto,
  QrCheckInDto,
  UpdateVisitorDto,
} from './visitors.dto';

@Injectable()
export class VisitorsService {
  constructor(
    @InjectRepository(Visitor) private readonly visitors: Repository<Visitor>,
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async create(orgId: string, actor: AuthenticatedUser, dto: CreateVisitorDto) {
    if (dto.facilityId) await this.assertFacility(orgId, dto.facilityId);
    const visitor = this.visitors.create({
      orgId,
      facilityId: dto.facilityId ?? null,
      fullName: dto.fullName,
      phone: dto.phone,
      email: dto.email ?? null,
      idType: dto.idType ?? null,
      idNumber: dto.idNumber ?? null,
      hostName: dto.hostName ?? null,
      purpose: dto.purpose ?? null,
      status: 'expected',
      qrToken: randomBytes(24).toString('base64url'),
      expectedAt: dto.expectedAt ? new Date(dto.expectedAt) : null,
      privacyConsent: dto.privacyConsent ?? false,
      createdByUserId: actor.id,
    });
    return this.visitors.save(visitor);
  }

  async findAll(
    orgId: string,
    filters: { facilityId?: string; status?: string; take?: number; q?: string },
  ) {
    const qb = this.visitors
      .createQueryBuilder('v')
      .leftJoinAndSelect('v.facility', 'facility')
      .leftJoinAndSelect('v.host', 'host')
      .where('v."orgId" = :orgId', { orgId })
      .orderBy('v."createdAt"', 'DESC');
    if (filters.facilityId) qb.andWhere('v."facilityId" = :fid', { fid: filters.facilityId });
    if (filters.status && (VISITOR_STATUSES as readonly string[]).includes(filters.status)) {
      qb.andWhere('v.status = :st', { st: filters.status });
    }
    if (filters.q) {
      qb.andWhere('(v."fullName" ILIKE :q OR v.phone ILIKE :q)', { q: `%${filters.q}%` });
    }
    const rows = await qb.getMany();
    return rows.slice(0, Math.min(filters.take ?? 100, 500));
  }

  async findOne(orgId: string, id: string) {
    const visitor = await this.visitors.findOne({
      where: { id, orgId },
      relations: { facility: true, host: true },
    });
    if (!visitor) throw new NotFoundException('Visitor not found');
    return visitor;
  }

  async update(orgId: string, id: string, dto: UpdateVisitorDto) {
    const visitor = await this.findOne(orgId, id);
    if (visitor.status !== 'expected') {
      throw new BadRequestException('Only expected visitors can be edited');
    }
    Object.assign(visitor, {
      ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
      ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      ...(dto.hostName !== undefined ? { hostName: dto.hostName } : {}),
      ...(dto.purpose !== undefined ? { purpose: dto.purpose } : {}),
      ...(dto.expectedAt !== undefined ? { expectedAt: new Date(dto.expectedAt) } : {}),
    });
    return this.visitors.save(visitor);
  }

  async checkIn(orgId: string, id: string, actor: AuthenticatedUser, dto: CheckInDto) {
    const visitor = await this.findOne(orgId, id);
    if (visitor.status === 'checked_in') {
      throw new BadRequestException('Visitor is already checked in');
    }
    if (visitor.status === 'cancelled') {
      throw new BadRequestException('Visitor registration was cancelled');
    }
    const facilityId = dto.facilityId ?? visitor.facilityId;
    if (facilityId) await this.assertFacility(orgId, facilityId);

    visitor.status = 'checked_in';
    visitor.checkedInAt = new Date();
    visitor.checkedOutAt = null;
    visitor.checkInMethod = dto.method ?? 'manual';
    visitor.checkedInByUserId = actor.id;
    if (facilityId && !visitor.facilityId) visitor.facilityId = facilityId;
    return this.visitors.save(visitor);
  }

  /** Resolve a scanned QR token and check the visitor in. */
  async checkInByToken(orgId: string, actor: AuthenticatedUser, dto: QrCheckInDto) {
    const visitor = await this.visitors.findOne({
      where: { qrToken: dto.token, orgId },
      relations: { facility: true },
    });
    if (!visitor) throw new NotFoundException('Invalid visitor pass');
    return this.checkIn(orgId, visitor.id, actor, {
      facilityId: dto.facilityId,
      method: 'qr',
    });
  }

  async checkOut(orgId: string, id: string, actor: AuthenticatedUser) {
    const visitor = await this.findOne(orgId, id);
    if (visitor.status !== 'checked_in') {
      throw new BadRequestException('Visitor is not checked in');
    }
    visitor.status = 'checked_out';
    visitor.checkedOutAt = new Date();
    return this.visitors.save(visitor);
  }

  async cancel(orgId: string, id: string) {
    const visitor = await this.findOne(orgId, id);
    if (visitor.status === 'checked_in') {
      throw new BadRequestException('Cannot cancel a checked-in visitor');
    }
    visitor.status = 'cancelled';
    return this.visitors.save(visitor);
  }

  private async assertFacility(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({ where: { id: facilityId, orgId } });
    if (!facility) throw new NotFoundException('Facility not found');
    return facility;
  }
}
