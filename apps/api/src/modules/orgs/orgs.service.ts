import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ROLE_PERMISSIONS, RoleName } from '@mindseye/shared';
import * as bcrypt from 'bcryptjs';
import { ConfigService } from '@nestjs/config';
import { Organisation } from '../../database/entities/organisation.entity';
import { User } from '../../database/entities/user.entity';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { UpdateOrgDto } from './orgs.dto';
import { BillingService } from '../billing/billing.service';

@Injectable()
export class OrgsService {
  constructor(
    @InjectRepository(Organisation)
    private readonly orgs: Repository<Organisation>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly config: ConfigService,
    private readonly billing: BillingService,
  ) {}

  findById(id: string) {
    return this.orgs.findOne({ where: { id } });
  }

  async update(id: string, dto: UpdateOrgDto) {
    const org = await this.orgs.findOne({ where: { id } });
    if (!org) throw new NotFoundException('Organisation not found');
    Object.assign(org, dto);
    return this.orgs.save(org);
  }

  /** List users belonging to the caller's organisation (tenant-scoped). */
  async listUsers(orgId: string) {
    return this.users.find({
      where: { orgId },
      select: [
        'id',
        'email',
        'firstName',
        'lastName',
        'role',
        'phone',
        'isActive',
        'lastLoginAt',
        'createdAt',
      ],
      order: { createdAt: 'DESC' },
    });
  }

  async inviteUser(orgId: string, dto: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: RoleName;
    phone?: string;
  }) {
    if (!ROLE_PERMISSIONS[dto.role]) {
      throw new BadRequestException('Unknown role');
    }
    const email = dto.email.toLowerCase().trim();
    const existing = await this.users.findOne({ where: { email } });
    if (existing) throw new BadRequestException('Email already registered');
    await this.billing.assertCapacity(orgId, 'users');
    const rounds = this.config.get<number>('app.bcryptRounds') ?? 12;
    const user = await this.users.save(
      this.users.create({
        orgId,
        email,
        passwordHash: await bcrypt.hash(dto.password, rounds),
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: dto.role,
        phone: dto.phone ?? null,
      }),
    );
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      permissions: ROLE_PERMISSIONS[user.role],
      createdAt: user.createdAt,
    };
  }

  async setUserActive(orgId: string, userId: string, isActive: boolean, actor: AuthenticatedUser) {
    if (userId === actor.id) {
      throw new BadRequestException('Cannot deactivate your own account');
    }
    const user = await this.users.findOne({ where: { id: userId, orgId } });
    if (!user) throw new NotFoundException('User not found');
    user.isActive = isActive;
    return this.users.save(user);
  }
}
