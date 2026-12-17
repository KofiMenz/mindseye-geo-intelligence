import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ParkingBay } from '../../database/entities/parking-bay.entity';
import { Vehicle } from '../../database/entities/vehicle.entity';
import { ParkingSession } from '../../database/entities/parking-session.entity';
import { Payment } from '../../database/entities/payment.entity';
import { Facility } from '../../database/entities/facility.entity';
import {
  CreateBayDto,
  CreateVehicleDto,
  EndSessionDto,
  StartSessionDto,
  UpdateBayDto,
} from './parking.dto';
import { AuthenticatedUser } from '../../common/types/authenticated-user';

@Injectable()
export class ParkingService {
  constructor(
    @InjectRepository(ParkingBay) private readonly bays: Repository<ParkingBay>,
    @InjectRepository(Vehicle) private readonly vehicles: Repository<Vehicle>,
    @InjectRepository(ParkingSession)
    private readonly sessions: Repository<ParkingSession>,
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    @InjectRepository(Facility) private readonly facilities: Repository<Facility>,
    private readonly dataSource: DataSource,
  ) {}

  // ── Bays ──────────────────────────────────────────────────
  findBays(orgId: string, facilityId: string, status?: string) {
    return this.bays.find({
      where: {
        orgId,
        facilityId,
        ...(status ? { status: status as ParkingBay['status'] } : {}),
      },
      order: { bayCode: 'ASC' },
    });
  }

  async createBay(orgId: string, facilityId: string, dto: CreateBayDto) {
    await this.assertFacility(orgId, facilityId);
    const dup = await this.bays.findOne({
      where: { orgId, facilityId, bayCode: dto.bayCode },
    });
    if (dup) throw new BadRequestException('Bay code already exists');
    return this.bays.save(
      this.bays.create({ ...dto, orgId, facilityId }),
    );
  }

  async updateBay(orgId: string, id: string, dto: UpdateBayDto) {
    const bay = await this.bays.findOne({ where: { id, orgId } });
    if (!bay) throw new NotFoundException('Bay not found');
    Object.assign(bay, dto);
    return this.bays.save(bay);
  }

  /** Live availability summary for a facility. */
  async availability(orgId: string, facilityId: string) {
    await this.assertFacility(orgId, facilityId);
    const rows = await this.bays
      .createQueryBuilder('b')
      .select('b.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('b."orgId" = :orgId AND b."facilityId" = :facilityId', {
        orgId,
        facilityId,
      })
      .groupBy('b.status')
      .getRawMany();
    const byStatus: Record<string, number> = {
      available: 0,
      occupied: 0,
      reserved: 0,
      out_of_service: 0,
    };
    for (const r of rows) byStatus[r.status] = Number(r.count);
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    return { total, ...byStatus, occupancyRate: total ? byStatus.occupied / total : 0 };
  }

  // ── Vehicles ──────────────────────────────────────────────
  findVehicles(orgId: string, userId?: string) {
    return this.vehicles.find({
      where: userId ? { orgId, userId } : { orgId },
      order: { createdAt: 'DESC' },
    });
  }

  async createVehicle(orgId: string, user: AuthenticatedUser, dto: CreateVehicleDto) {
    const plate = dto.plateNumber.toUpperCase().replace(/\s+/g, '');
    const dup = await this.vehicles.findOne({ where: { orgId, plateNumber: plate } });
    if (dup) throw new BadRequestException('Vehicle already registered');
    return this.vehicles.save(
      this.vehicles.create({
        ...dto,
        plateNumber: plate,
        orgId,
        userId: user.id,
        ownerName: dto.ownerName ?? `${user.email}`,
      }),
    );
  }

  // ── Sessions ──────────────────────────────────────────────
  /**
   * Start a parking session. Auto-assign picks the first available bay
   * matching accessibility/EV requirements (first-fit; nearest-bay selection
   * lands with floor-plan coordinates in a later phase).
   */
  async startSession(orgId: string, user: AuthenticatedUser, dto: StartSessionDto) {
    await this.assertFacility(orgId, dto.facilityId);

    // Resolve vehicle (existing or register-on-the-fly by plate)
    let vehicle: Vehicle | null = null;
    if (dto.vehicleId) {
      vehicle = await this.vehicles.findOne({
        where: { id: dto.vehicleId, orgId },
      });
      if (!vehicle) throw new NotFoundException('Vehicle not found');
    } else if (dto.plateNumber) {
      const plate = dto.plateNumber.toUpperCase().replace(/\s+/g, '');
      vehicle =
        (await this.vehicles.findOne({ where: { orgId, plateNumber: plate } })) ??
        (await this.vehicles.save(
          this.vehicles.create({
            orgId,
            userId: user.id,
            plateNumber: plate,
            ownerName: user.email,
          }),
        ));
    } else {
      throw new BadRequestException('vehicleId or plateNumber is required');
    }

    // One active session per vehicle
    const active = await this.sessions.findOne({
      where: { orgId, vehicleId: vehicle.id, status: 'active' },
    });
    if (active) {
      throw new BadRequestException('Vehicle already has an active session');
    }

    // Resolve bay
    let bay: ParkingBay | null = null;
    if (dto.bayId) {
      bay = await this.bays.findOne({
        where: { id: dto.bayId, orgId, facilityId: dto.facilityId },
      });
      if (!bay) throw new NotFoundException('Bay not found');
      if (bay.status !== 'available') {
        throw new BadRequestException(`Bay ${bay.bayCode} is ${bay.status}`);
      }
    } else {
      const qb = this.bays
        .createQueryBuilder('b')
        .where('b."orgId" = :orgId AND b."facilityId" = :facilityId AND b.status = :st', {
          orgId,
          facilityId: dto.facilityId,
          st: 'available',
        })
        .orderBy('b."bayCode"', 'ASC')
        .take(1);
      if (dto.accessibleRequired) qb.andWhere('b."isAccessible" = true');
      if (dto.evRequired) qb.andWhere('b."isEv" = true');
      bay = await qb.getOne();
      if (!bay) throw new BadRequestException('No suitable bay available');
    }

    // Transaction: claim bay + create session atomically
    return this.dataSource.transaction(async (em) => {
      const claimed = await em
        .createQueryBuilder()
        .update(ParkingBay)
        .set({ status: 'occupied' })
        .where('id = :id AND status = :st', { id: bay!.id, st: 'available' })
        .execute();
      if (!claimed.affected) {
        throw new BadRequestException('Bay was just taken — retry');
      }
      const session = await em.save(
        em.create(ParkingSession, {
          orgId,
          facilityId: dto.facilityId,
          bayId: bay!.id,
          vehicleId: vehicle!.id,
          userId: user.id,
          status: 'active',
          entryMethod: dto.entryMethod ?? 'app',
          startedAt: new Date(),
        }),
      );
      return { session, bay: bay!, vehicle: vehicle! };
    });
  }

  async endSession(orgId: string, sessionId: string, user: AuthenticatedUser, dto: EndSessionDto) {
    const session = await this.sessions.findOne({
      where: { id: sessionId, orgId },
      relations: { bay: true, facility: true },
    });
    if (!session) throw new NotFoundException('Session not found');
    if (session.status !== 'active') {
      throw new BadRequestException('Session is not active');
    }

    return this.dataSource.transaction(async (em) => {
      const endedAt = new Date();
      const hours =
        (endedAt.getTime() - session.startedAt.getTime()) / 3_600_000;
      const rate = session.facility?.parkingHourlyRate ?? 0;
      const fee = Math.round(hours * rate * 100) / 100;

      await em.update(ParkingBay, session.bayId, { status: 'available' });
      await em.update(ParkingSession, session.id, {
        status: 'completed',
        endedAt,
        feeAmount: fee,
        paymentRef: dto.paymentRef ?? null,
      });

      if (dto.provider && dto.paymentRef) {
        await em.save(
          em.create(Payment, {
            orgId,
            sessionId: session.id,
            provider: dto.provider,
            amount: fee,
            status: 'succeeded',
            reference: dto.paymentRef,
          }),
        );
      } else if (fee > 0) {
        // Record an outstanding manual/cash payment expectation
        await em.save(
          em.create(Payment, {
            orgId,
            sessionId: session.id,
            provider: 'manual',
            amount: fee,
            status: 'pending',
            reference: `PARK-${session.id.slice(0, 8).toUpperCase()}`,
          }),
        );
      }

      return { sessionId: session.id, endedAt, feeAmount: fee, currency: 'GHS' };
    });
  }

  async findSessions(orgId: string, filters: { facilityId?: string; status?: string; take?: number }) {
    const sessions = await this.sessions.find({
      where: {
        orgId,
        ...(filters.facilityId ? { facilityId: filters.facilityId } : {}),
        ...(filters.status ? { status: filters.status as ParkingSession['status'] } : {}),
      },
      relations: { bay: true, vehicle: true },
      order: { startedAt: 'DESC' },
      take: Math.min(filters.take ?? 100, 500),
    });
    return sessions;
  }

  private async assertFacility(orgId: string, facilityId: string) {
    const facility = await this.facilities.findOne({
      where: { id: facilityId, orgId },
    });
    if (!facility) throw new NotFoundException('Facility not found');
    return facility;
  }
}
