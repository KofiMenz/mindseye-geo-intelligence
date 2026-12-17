import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { AuditService } from '../audit/audit.service';
import { AuthService } from './auth.service';
import { ConsentDto, LoginDto, RefreshDto, RegisterDto } from './auth.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { ConsentRecord } from '../../database/entities/consent-record.entity';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ROLE_PERMISSIONS } from '@mindseye/shared';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly audit: AuditService,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(ConsentRecord)
    private readonly consents: Repository<ConsentRecord>,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    const result = await this.auth.register(dto, this.deviceLabel(req));
    await this.audit.log(
      {
        action: 'user.register',
        entityType: 'user',
        entityId: result.user.id,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
      { id: result.user.id, orgId: result.user.orgId, role: result.user.role, permissions: result.user.permissions, email: result.user.email },
    );
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    const result = await this.auth.login(dto, this.deviceLabel(req));
    await this.audit.log(
      {
        action: 'user.login',
        entityType: 'user',
        entityId: result.user.id,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
      { id: result.user.id, orgId: result.user.orgId, role: result.user.role, permissions: result.user.permissions, email: result.user.email },
    );
    return result;
  }

  @Public()
  @Post('refresh')
  refresh(@Body() dto: RefreshDto, @Req() req: Request) {
    return this.auth.refresh(dto.refreshToken, this.deviceLabel(req));
  }

  @Public()
  @Post('logout')
  logout(@Body() dto: RefreshDto) {
    return this.auth.logout(dto.refreshToken);
  }

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    const entity = await this.users.findOne({
      where: { id: user.id },
      relations: { org: true },
    });
    if (!entity) throw new UnauthorizedException();
    return {
      id: entity.id,
      orgId: entity.orgId,
      email: entity.email,
      firstName: entity.firstName,
      lastName: entity.lastName,
      role: entity.role,
      permissions: ROLE_PERMISSIONS[entity.role] ?? [],
      org: entity.org
        ? { id: entity.org.id, name: entity.org.name, slug: entity.org.slug, plan: entity.org.plan }
        : null,
    };
  }

  /** Record privacy consent (Ghana Data Protection Act 2012 / Act 843). */
  @Post('consent')
  async consent(@CurrentUser() user: AuthenticatedUser, @Body() dto: ConsentDto, @Req() req: Request) {
    if (typeof dto.granted !== 'boolean') {
      throw new BadRequestException('granted must be a boolean');
    }
    const record = await this.consents.save(
      this.consents.create({
        orgId: user.orgId,
        userId: user.id,
        purpose: dto.purpose,
        granted: dto.granted,
        policyVersion: dto.policyVersion,
        ip: req.ip ?? null,
        userAgent: (req.headers['user-agent'] as string) ?? null,
      }),
    );
    await this.audit.log(
      {
        action: dto.granted ? 'consent.granted' : 'consent.revoked',
        entityType: 'consent_record',
        entityId: record.id,
        metadata: { purpose: dto.purpose, policyVersion: dto.policyVersion },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
      user,
    );
    return record;
  }

  private deviceLabel(req: Request): string | undefined {
    const ua = req.headers['user-agent'];
    return ua ? ua.slice(0, 100) : undefined;
  }
}
