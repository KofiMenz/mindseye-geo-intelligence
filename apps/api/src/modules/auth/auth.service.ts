import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { ROLE_PERMISSIONS, RoleName } from '@mindseye/shared';
import { User } from '../../database/entities/user.entity';
import { Organisation } from '../../database/entities/organisation.entity';
import { RefreshToken } from '../../database/entities/refresh-token.entity';
import { JwtPayload } from '../../common/types/authenticated-user';
import { LoginDto, RegisterDto } from './auth.dto';

const sha256 = (value: string) =>
  crypto.createHash('sha256').update(value).digest('hex');

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Organisation)
    private readonly orgs: Repository<Organisation>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokens: Repository<RefreshToken>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private permissionsFor(role: RoleName) {
    return ROLE_PERMISSIONS[role] ?? [];
  }

  private async issueTokens(user: User, deviceLabel?: string) {
    const payload: JwtPayload & { email: string } = {
      sub: user.id,
      orgId: user.orgId,
      role: user.role,
      permissions: this.permissionsFor(user.role),
      type: 'access',
      email: user.email,
    };
    const accessToken = await this.jwt.signAsync(payload);

    const refreshToken = crypto.randomBytes(48).toString('hex');
    const refreshExpires = this.config.get<string>(
      'app.jwtRefreshExpiresIn',
    );
    const expiresAt = this.addExpiresIn(refreshExpires ?? '7d');
    await this.refreshTokens.save(
      this.refreshTokens.create({
        userId: user.id,
        tokenHash: sha256(refreshToken),
        expiresAt,
        deviceLabel: deviceLabel ?? null,
      }),
    );

    return { accessToken, refreshToken, expiresIn: refreshExpires };
  }

  private addExpiresIn(expiresIn: string): Date {
    const match = /^(\d+)([smhd])$/.exec(expiresIn);
    const date = new Date();
    if (!match) {
      date.setDate(date.getDate() + 7);
      return date;
    }
    const n = Number(match[1]);
    switch (match[2]) {
      case 's':
        date.setSeconds(date.getSeconds() + n);
        break;
      case 'm':
        date.setMinutes(date.getMinutes() + n);
        break;
      case 'h':
        date.setHours(date.getHours() + n);
        break;
      case 'd':
        date.setDate(date.getDate() + n);
        break;
    }
    return date;
  }

  async register(dto: RegisterDto, deviceLabel?: string) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.users.findOne({ where: { email } });
    if (existing) throw new ConflictException('Email already registered');

    let org: Organisation | null = null;
    if (dto.orgName) {
      const slug = slugify(dto.orgName);
      const slugTaken = await this.orgs.findOne({ where: { slug } });
      org = await this.orgs.save(
        this.orgs.create({
          name: dto.orgName,
          slug: slugTaken ? `${slug}-${crypto.randomBytes(3).toString('hex')}` : slug,
          plan: 'trial',
          country: 'GH',
          contactEmail: email,
          phone: dto.phone ?? null,
          address: dto.orgAddress ?? null,
        }),
      );
    }

    const rounds = this.config.get<number>('app.bcryptRounds') ?? 12;
    const user = await this.users.save(
      this.users.create({
        orgId: org?.id ?? null,
        email,
        passwordHash: await bcrypt.hash(dto.password, rounds),
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: 'org_admin',
        phone: dto.phone ?? null,
      }),
    );

    const tokens = await this.issueTokens(user, deviceLabel);
    return { user: this.publicUser(user), ...tokens };
  }

  async login(dto: LoginDto, deviceLabel?: string) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.users.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }
    user.lastLoginAt = new Date();
    await this.users.save(user);
    const tokens = await this.issueTokens(user, deviceLabel);
    return { user: this.publicUser(user), ...tokens };
  }

  async refresh(refreshToken: string, deviceLabel?: string) {
    const stored = await this.refreshTokens.findOne({
      where: { tokenHash: sha256(refreshToken) },
      relations: { user: true },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const user = stored.user;
    if (!user.isActive) throw new UnauthorizedException('Account is disabled');
    stored.revokedAt = new Date();
    await this.refreshTokens.save(stored);
    const tokens = await this.issueTokens(user, deviceLabel);
    return { user: this.publicUser(user), ...tokens };
  }

  async logout(refreshToken: string) {
    const stored = await this.refreshTokens.findOne({
      where: { tokenHash: sha256(refreshToken) },
    });
    if (stored && !stored.revokedAt) {
      stored.revokedAt = new Date();
      await this.refreshTokens.save(stored);
    }
    return { success: true };
  }

  private publicUser(user: User) {
    return {
      id: user.id,
      orgId: user.orgId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      permissions: this.permissionsFor(user.role),
      createdAt: user.createdAt,
    };
  }
}
