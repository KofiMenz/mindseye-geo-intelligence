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
import { SecurityService } from './security.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  AddNoteDto,
  CreateAlertDto,
  CreateIncidentDto,
  ResolveAlertDto,
  UpdateIncidentDto,
} from './security.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class SecurityController {
  constructor(
    private readonly svc: SecurityService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  // ── Incidents ─────────────────────────────────────────────
  @Get('incidents')
  @RequirePermissions('incidents:read')
  findIncidents(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('type') type?: string,
    @Query('take') take?: string,
  ) {
    return this.svc.findIncidents(this.orgId(user), {
      facilityId,
      status,
      severity,
      type,
      take: take ? Number(take) : undefined,
    });
  }

  @Get('incidents/:id')
  @RequirePermissions('incidents:read')
  findIncident(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.findIncident(this.orgId(user), id);
  }

  @Post('incidents')
  @RequirePermissions('incidents:write')
  async createIncident(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateIncidentDto) {
    const incident = await this.svc.createIncident(this.orgId(user), user, dto);
    await this.audit.log(
      {
        action: 'incident.create',
        entityType: 'incident',
        entityId: incident.id,
        metadata: { type: dto.type, severity: dto.severity },
      },
      user,
    );
    return incident;
  }

  @Patch('incidents/:id')
  @RequirePermissions('incidents:write')
  async updateIncident(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateIncidentDto,
  ) {
    const incident = await this.svc.updateIncident(this.orgId(user), id, user, dto);
    await this.audit.log(
      {
        action: 'incident.update',
        entityType: 'incident',
        entityId: id,
        metadata: { status: dto.status, severity: dto.severity },
      },
      user,
    );
    return incident;
  }

  @Post('incidents/:id/notes')
  @RequirePermissions('incidents:write')
  addNote(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: AddNoteDto,
  ) {
    return this.svc.addNote(this.orgId(user), id, user, dto);
  }

  // ── Emergency alerts ──────────────────────────────────────
  @Get('alerts')
  @RequirePermissions('emergency:read')
  findAlerts(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
    @Query('active') active?: string,
  ) {
    return this.svc.findAlerts(this.orgId(user), {
      facilityId,
      status,
      active: active === 'true' || active === '1',
    });
  }

  @Post('alerts')
  @RequirePermissions('emergency:write')
  async triggerAlert(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAlertDto) {
    const alert = await this.svc.triggerAlert(this.orgId(user), user, dto);
    await this.audit.log(
      {
        action: 'alert.trigger',
        entityType: 'emergency_alert',
        entityId: alert.id,
        metadata: { type: dto.type, severity: dto.severity },
      },
      user,
    );
    return alert;
  }

  @Post('alerts/:id/resolve')
  @RequirePermissions('emergency:write')
  async resolveAlert(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ResolveAlertDto,
  ) {
    const alert = await this.svc.resolveAlert(this.orgId(user), id, user, dto);
    await this.audit.log(
      { action: 'alert.resolve', entityType: 'emergency_alert', entityId: id },
      user,
    );
    return alert;
  }
}
