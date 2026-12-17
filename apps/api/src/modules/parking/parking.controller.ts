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
import { ParkingService } from './parking.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CreateBayDto,
  CreateVehicleDto,
  EndSessionDto,
  StartSessionDto,
  UpdateBayDto,
} from './parking.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class ParkingController {
  constructor(
    private readonly svc: ParkingService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  // ── Bays ──────────────────────────────────────────────────
  @Get('facilities/:facilityId/parking/bays')
  @RequirePermissions('parking:read')
  findBays(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
    @Query('status') status?: string,
  ) {
    return this.svc.findBays(this.orgId(user), facilityId, status);
  }

  @Get('facilities/:facilityId/parking/availability')
  @RequirePermissions('parking:read')
  availability(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
  ) {
    return this.svc.availability(this.orgId(user), facilityId);
  }

  @Post('facilities/:facilityId/parking/bays')
  @RequirePermissions('parking:write')
  async createBay(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
    @Body() dto: CreateBayDto,
  ) {
    const bay = await this.svc.createBay(this.orgId(user), facilityId, dto);
    await this.audit.log(
      { action: 'parking_bay.create', entityType: 'parking_bay', entityId: bay.id },
      user,
    );
    return bay;
  }

  @Patch('parking/bays/:id')
  @RequirePermissions('parking:write')
  async updateBay(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateBayDto,
  ) {
    return this.svc.updateBay(this.orgId(user), id, dto);
  }

  // ── Vehicles ──────────────────────────────────────────────
  @Get('parking/vehicles')
  @RequirePermissions('parking:read')
  findVehicles(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.findVehicles(this.orgId(user));
  }

  @Post('parking/vehicles')
  @RequirePermissions('parking:write')
  createVehicle(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateVehicleDto) {
    return this.svc.createVehicle(this.orgId(user), user, dto);
  }

  // ── Sessions ──────────────────────────────────────────────
  @Post('parking/sessions/start')
  @RequirePermissions('parking:write')
  async startSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: StartSessionDto,
  ) {
    const result = await this.svc.startSession(this.orgId(user), user, dto);
    await this.audit.log(
      {
        action: 'parking_session.start',
        entityType: 'parking_session',
        entityId: result.session.id,
        metadata: { bayCode: result.bay.bayCode, plate: result.vehicle.plateNumber },
      },
      user,
    );
    return result;
  }

  @Post('parking/sessions/:id/end')
  @RequirePermissions('parking:write')
  async endSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: EndSessionDto,
  ) {
    const result = await this.svc.endSession(this.orgId(user), id, user, dto);
    await this.audit.log(
      { action: 'parking_session.end', entityType: 'parking_session', entityId: id },
      user,
    );
    return result;
  }

  @Get('parking/sessions')
  @RequirePermissions('parking:read')
  findSessions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
    @Query('take') take?: string,
  ) {
    return this.svc.findSessions(this.orgId(user), {
      facilityId,
      status,
      take: take ? Number(take) : undefined,
    });
  }
}
