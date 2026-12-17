import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { StaffService } from './staff.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CheckInDto,
  ListAttendanceQuery,
  UpsertStaffProfileDto,
} from './staff.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class StaffController {
  constructor(
    private readonly svc: StaffService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  // ── Staff directory & profiles ────────────────────────────
  @Get('staff')
  @RequirePermissions('users:read')
  listStaff(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.listStaff(this.orgId(user));
  }

  @Get('staff/:userId/profile')
  @RequirePermissions('users:read')
  getProfile(@CurrentUser() user: AuthenticatedUser, @Param('userId') userId: string) {
    return this.svc.getProfile(this.orgId(user), userId);
  }

  @Put('staff/:userId/profile')
  @RequirePermissions('users:write')
  async upsertProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') userId: string,
    @Body() dto: UpsertStaffProfileDto,
  ) {
    const profile = await this.svc.upsertProfile(this.orgId(user), userId, dto);
    await this.audit.log(
      { action: 'staff_profile.upsert', entityType: 'staff_profile', entityId: profile.id },
      user,
    );
    return profile;
  }

  @Get('staff/:userId/attendance-consent')
  @RequirePermissions('users:read')
  consentStatus(@CurrentUser() user: AuthenticatedUser, @Param('userId') userId: string) {
    return this.svc.consentStatus(this.orgId(user), userId);
  }

  // ── Attendance (self-service check-in/out) ────────────────
  @Post('attendance/check-in')
  @RequirePermissions('attendance:write')
  async checkIn(@CurrentUser() user: AuthenticatedUser, @Body() dto: CheckInDto) {
    const record = await this.svc.checkIn(user, dto);
    await this.audit.log(
      { action: 'attendance.check_in', entityType: 'attendance_record', entityId: record.id },
      user,
    );
    return record;
  }

  @Post('attendance/check-out')
  @RequirePermissions('attendance:write')
  async checkOut(@CurrentUser() user: AuthenticatedUser) {
    const record = await this.svc.checkOut(user);
    await this.audit.log(
      { action: 'attendance.check_out', entityType: 'attendance_record', entityId: record.id },
      user,
    );
    return record;
  }

  @Get('attendance')
  @RequirePermissions('attendance:read')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() q: ListAttendanceQuery,
  ) {
    return this.svc.listAttendance(this.orgId(user), user, q);
  }
}
