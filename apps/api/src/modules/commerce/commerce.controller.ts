import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CommerceService } from './commerce.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CreateEventDto,
  CreateExhibitorDto,
  CreateTenantDto,
  UpdateEventDto,
  UpdateExhibitorDto,
  UpdateTenantDto,
} from './commerce.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class CommerceController {
  constructor(
    private readonly svc: CommerceService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  // ── Tenants ───────────────────────────────────────────────
  @Get('tenants')
  @RequirePermissions('tenants:read')
  findTenants(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('q') q?: string,
  ) {
    return this.svc.findTenants(this.orgId(user), { facilityId, status, category, q });
  }

  @Get('tenants/:id')
  @RequirePermissions('tenants:read')
  findTenant(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.findTenant(this.orgId(user), id);
  }

  @Post('tenants')
  @RequirePermissions('tenants:write')
  async createTenant(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTenantDto) {
    const tenant = await this.svc.createTenant(this.orgId(user), dto);
    await this.audit.log(
      { action: 'tenant.create', entityType: 'tenant', entityId: tenant.id },
      user,
    );
    return tenant;
  }

  @Patch('tenants/:id')
  @RequirePermissions('tenants:write')
  async updateTenant(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateTenantDto,
  ) {
    const tenant = await this.svc.updateTenant(this.orgId(user), id, dto);
    await this.audit.log(
      { action: 'tenant.update', entityType: 'tenant', entityId: id },
      user,
    );
    return tenant;
  }

  // ── Facility events / exhibitions ─────────────────────────
  @Get('events')
  @RequirePermissions('events:read')
  findEvents(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('upcoming') upcoming?: string,
  ) {
    return this.svc.findEvents(this.orgId(user), {
      facilityId,
      status,
      type,
      upcoming: upcoming === 'true' || upcoming === '1',
    });
  }

  @Get('events/:id')
  @RequirePermissions('events:read')
  findEvent(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.findEvent(this.orgId(user), id);
  }

  @Post('events')
  @RequirePermissions('events:write')
  async createEvent(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateEventDto) {
    const event = await this.svc.createEvent(this.orgId(user), user, dto);
    await this.audit.log(
      { action: 'event.create', entityType: 'facility_event', entityId: event.id },
      user,
    );
    return event;
  }

  @Patch('events/:id')
  @RequirePermissions('events:write')
  async updateEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
  ) {
    const event = await this.svc.updateEvent(this.orgId(user), id, dto);
    await this.audit.log(
      { action: 'event.update', entityType: 'facility_event', entityId: id },
      user,
    );
    return event;
  }

  // ── Exhibitors ────────────────────────────────────────────
  @Get('events/:id/exhibitors')
  @RequirePermissions('events:read')
  findExhibitors(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.findExhibitors(this.orgId(user), id);
  }

  @Post('events/:id/exhibitors')
  @RequirePermissions('events:write')
  async addExhibitor(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CreateExhibitorDto,
  ) {
    const exhibitor = await this.svc.addExhibitor(this.orgId(user), id, dto);
    await this.audit.log(
      { action: 'exhibitor.add', entityType: 'exhibitor', entityId: exhibitor.id },
      user,
    );
    return exhibitor;
  }

  @Patch('events/:eventId/exhibitors/:exhibitorId')
  @RequirePermissions('events:write')
  updateExhibitor(
    @CurrentUser() user: AuthenticatedUser,
    @Param('eventId') eventId: string,
    @Param('exhibitorId') exhibitorId: string,
    @Body() dto: UpdateExhibitorDto,
  ) {
    return this.svc.updateExhibitor(this.orgId(user), eventId, exhibitorId, dto);
  }
}
