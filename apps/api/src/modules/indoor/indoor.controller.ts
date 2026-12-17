import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { IndoorService } from './indoor.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CreateBeaconDto,
  PositioningReportDto,
  QrCheckInDto,
  UpdateBeaconDto,
} from './indoor.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class IndoorController {
  constructor(
    private readonly svc: IndoorService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  // ── Beacon registry ───────────────────────────────────────
  @Get('facilities/:facilityId/beacons')
  @RequirePermissions('facilities:read')
  findBeacons(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
  ) {
    return this.svc.findBeacons(this.orgId(user), facilityId);
  }

  @Post('facilities/:facilityId/beacons')
  @RequirePermissions('facilities:write')
  async createBeacon(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
    @Body() dto: CreateBeaconDto,
  ) {
    const beacon = await this.svc.createBeacon(this.orgId(user), facilityId, dto);
    await this.audit.log(
      { action: 'beacon.create', entityType: 'positioning_beacon', entityId: beacon.id },
      user,
    );
    return beacon;
  }

  @Patch('beacons/:id')
  @RequirePermissions('facilities:write')
  async updateBeacon(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateBeaconDto,
  ) {
    return this.svc.updateBeacon(this.orgId(user), id, dto);
  }

  @Delete('beacons/:id')
  @RequirePermissions('facilities:write')
  async deleteBeacon(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.deleteBeacon(this.orgId(user), id);
  }

  // ── Positioning ingestion ─────────────────────────────────
  @Post('positioning/report')
  @RequirePermissions('events:write')
  report(@CurrentUser() user: AuthenticatedUser, @Body() dto: PositioningReportDto) {
    return this.svc.report(this.orgId(user), dto);
  }

  @Post('positioning/qr-checkin')
  @RequirePermissions('events:write')
  qrCheckIn(@CurrentUser() user: AuthenticatedUser, @Body() dto: QrCheckInDto) {
    return this.svc.qrCheckIn(this.orgId(user), dto);
  }

  @Get('positioning/events')
  @RequirePermissions('events:read')
  recentSightings(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('take') take?: string,
  ) {
    return this.svc.recentSightings(
      this.orgId(user),
      facilityId,
      take ? Number(take) : 100,
    );
  }
}
