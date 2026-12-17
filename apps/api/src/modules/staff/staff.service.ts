import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AttendanceRecord,
  StaffProfile,
} from '../../database/entities/staff.entity';
import { ConsentRecord } from '../../database/entities/consent-record.entity';
import { Facility } from '../../database/entities/facility.entity';
import { User } from '../../database/entities/user.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CheckInDto, ListAttendanceQuery, UpsertStaffProfileDto } from './staff.dto';

const ATTENDANCE_PURPOSE = 'attendance_tracking';

@Injectable()
export class StaffService {
  constructor(
    @InjectRepository(StaffProfile) private readonly profiles: Repository<StaffProfile>,
    @InjectRepository(AttendanceRecord) private readonly records: Repository<AttendanceRecord>,
    @InjectRepository(ConsentRecord) private readonly consents: Repository<ConsentRecord>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
  ) {}

  /** Staff directory: org users joined with their staff profile. */
  async listStaff(orgId: string) {
    const users = await this.users.find({
      where: { orgId },
      order: { createdAt: 'ASC' },
      take: 500,
    });
    const profiles = await this.profiles.find({ where: { orgId } });
    const byUser = new Map(profiles.map((p) => [p.userId, p]));
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      isActive: u.isActive,
      profile: byUser.get(u.id) ?? null,
    }));
  }

  async upsertProfile(orgId: string, targetUserId: string, dto: UpsertStaffProfileDto) {
    const user = await this.users.findOne({ where: { id: targetUserId, orgId } });
    if (!user) throw new NotFoundException('User not found');

    let profile = await this.profiles.findOne({ where: { orgId, userId: targetUserId } });
    if (!profile) {
      profile = this.profiles.create({ orgId, userId: targetUserId });
    }
    if (dto.employeeId !== undefined) profile.employeeId = dto.employeeId || null;
    if (dto.department !== undefined) profile.department = dto.department || null;
    if (dto.position !== undefined) profile.position = dto.position || null;
    // attendanceConsent is only set from a real ConsentRecord (see checkIn),
    // never asserted by a manager on the staff member's behalf.
    profile.attendanceConsent = await this.hasAttendanceConsent(targetUserId);
    return this.profiles.save(profile);
  }

  async getProfile(orgId: string, targetUserId: string) {
    const profile = await this.profiles.findOne({
      where: { orgId, userId: targetUserId },
      relations: { user: true },
    });
    if (!profile) throw new NotFoundException('Staff profile not found');
    return profile;
  }

  async consentStatus(orgId: string, targetUserId: string) {
    const granted = await this.hasAttendanceConsent(targetUserId);
    const latest = await this.consents.findOne({
      where: { orgId, userId: targetUserId, purpose: ATTENDANCE_PURPOSE },
      order: { createdAt: 'DESC' },
    });
    return {
      purpose: ATTENDANCE_PURPOSE,
      granted,
      policyVersion: latest?.policyVersion ?? null,
      consentedAt: latest?.createdAt ?? null,
    };
  }

  /** Consent-based attendance check-in. Requires a granted Act 843 consent. */
  async checkIn(user: AuthenticatedUser, dto: CheckInDto) {
    const orgId = user.orgId;
    if (!orgId) throw new BadRequestException('No organisation context');

    const openRecord = await this.records
      .createQueryBuilder('r')
      .where('r."orgId" = :orgId', { orgId })
      .andWhere('r."userId" = :uid', { uid: user.id })
      .andWhere('r."checkedOutAt" IS NULL')
      .getOne();
    if (openRecord) throw new BadRequestException('Already checked in');

    const consent = await this.latestConsent(user.id);
    if (!consent || !consent.granted) {
      throw new ForbiddenException(
        'Attendance tracking requires explicit consent (purpose: attendance_tracking)',
      );
    }

    if (dto.facilityId) {
      const facility = await this.facilities.findOne({
        where: { id: dto.facilityId, orgId },
      });
      if (!facility) throw new NotFoundException('Facility not found');
    }

    const record = this.records.create({
      orgId,
      userId: user.id,
      facilityId: dto.facilityId ?? null,
      method: dto.method,
      checkedInAt: new Date(),
      consentRecordId: consent.id,
      notes: dto.notes ?? null,
    });
    return this.records.save(record);
  }

  async checkOut(user: AuthenticatedUser) {
    const orgId = user.orgId;
    if (!orgId) throw new BadRequestException('No organisation context');
    const record = await this.records
      .createQueryBuilder('r')
      .where('r."orgId" = :orgId', { orgId })
      .andWhere('r."userId" = :uid', { uid: user.id })
      .andWhere('r."checkedOutAt" IS NULL')
      .getOne();
    if (!record) throw new BadRequestException('No open attendance record');
    record.checkedOutAt = new Date();
    return this.records.save(record);
  }

  async listAttendance(orgId: string, actor: AuthenticatedUser, q: ListAttendanceQuery) {
    // Staff may only see their own records; users:read holders see the org
    // (optionally filtered by ?userId=).
    const effectiveUserId = actor.permissions.includes('users:read')
      ? q.userId
      : actor.id;

    const qb = this.records
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.user', 'user')
      .leftJoinAndSelect('r.facility', 'facility')
      .where('r."orgId" = :orgId', { orgId })
      .orderBy('r."checkedInAt"', 'DESC');

    if (effectiveUserId) qb.andWhere('r."userId" = :uid', { uid: effectiveUserId });
    if (q.facilityId) qb.andWhere('r."facilityId" = :fid', { fid: q.facilityId });
    if (q.from) qb.andWhere('r."checkedInAt" >= :from', { from: new Date(q.from) });
    if (q.to) qb.andWhere('r."checkedInAt" <= :to', { to: new Date(q.to) });
    const rows = await qb.getMany();
    return rows.slice(0, Math.min(Number(q.take ?? 100), 500));
  }

  private async hasAttendanceConsent(userId: string) {
    const consent = await this.latestConsent(userId);
    return !!consent?.granted;
  }

  private latestConsent(userId: string) {
    return this.consents.findOne({
      where: { userId, purpose: ATTENDANCE_PURPOSE },
      order: { createdAt: 'DESC' },
    });
  }
}
