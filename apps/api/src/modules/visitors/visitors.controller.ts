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
import { VisitorsService } from './visitors.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CheckInDto,
  CreateVisitorDto,
  QrCheckInDto,
  UpdateVisitorDto,
} from './visitors.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class VisitorsController {
  constructor(
    private readonly svc: VisitorsService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  @Get('visitors')
  @RequirePermissions('visitors:read')
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
    @Query('take') take?: string,
  ) {
    return this.svc.findAll(this.orgId(user), {
      facilityId,
      status,
      q,
      take: take ? Number(take) : undefined,
    });
  }

  @Get('visitors/:id')
  @RequirePermissions('visitors:read')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.findOne(this.orgId(user), id);
  }

  @Post('visitors')
  @RequirePermissions('visitors:write')
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateVisitorDto) {
    const visitor = await this.svc.create(this.orgId(user), user, dto);
    await this.audit.log(
      { action: 'visitor.create', entityType: 'visitor', entityId: visitor.id },
      user,
    );
    return visitor;
  }

  @Patch('visitors/:id')
  @RequirePermissions('visitors:write')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateVisitorDto,
  ) {
    return this.svc.update(this.orgId(user), id, dto);
  }

  @Post('visitors/:id/check-in')
  @RequirePermissions('visitors:write')
  async checkIn(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CheckInDto,
  ) {
    const visitor = await this.svc.checkIn(this.orgId(user), id, user, dto);
    await this.audit.log(
      { action: 'visitor.check_in', entityType: 'visitor', entityId: id },
      user,
    );
    return visitor;
  }

  @Post('visitors/check-in-qr')
  @RequirePermissions('visitors:write')
  async checkInQr(@CurrentUser() user: AuthenticatedUser, @Body() dto: QrCheckInDto) {
    const visitor = await this.svc.checkInByToken(this.orgId(user), user, dto);
    await this.audit.log(
      { action: 'visitor.check_in_qr', entityType: 'visitor', entityId: visitor.id },
      user,
    );
    return visitor;
  }

  @Post('visitors/:id/check-out')
  @RequirePermissions('visitors:write')
  async checkOut(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const visitor = await this.svc.checkOut(this.orgId(user), id, user);
    await this.audit.log(
      { action: 'visitor.check_out', entityType: 'visitor', entityId: id },
      user,
    );
    return visitor;
  }

  @Post('visitors/:id/cancel')
  @RequirePermissions('visitors:write')
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.cancel(this.orgId(user), id);
  }
}
