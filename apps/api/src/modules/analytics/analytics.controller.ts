import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AnalyticsService } from './analytics.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { FootfallQuery, ZoneAnalyticsQuery } from './analytics.dto';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly svc: AnalyticsService) {}

  private orgId(user: AuthenticatedUser): string {
    return user.orgId ?? '';
  }

  @Get('summary')
  @RequirePermissions('analytics:read')
  summary(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.summary(this.orgId(user));
  }

  @Get('footfall')
  @RequirePermissions('analytics:read')
  footfall(@CurrentUser() user: AuthenticatedUser, @Query() q: FootfallQuery) {
    return this.svc.footfall(this.orgId(user), q);
  }

  @Get('footfall/export')
  @RequirePermissions('analytics:export')
  async exportFootfall(
    @CurrentUser() user: AuthenticatedUser,
    @Query() q: FootfallQuery,
    @Res() res: Response,
  ) {
    const csv = await this.svc.exportFootfall(this.orgId(user), q);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="footfall.csv"');
    res.send(csv);
  }

  @Get('crowd')
  @RequirePermissions('analytics:read')
  crowd(@CurrentUser() user: AuthenticatedUser, @Query() q: ZoneAnalyticsQuery) {
    return this.svc.currentCrowd(this.orgId(user), q);
  }

  @Get('dwell')
  @RequirePermissions('analytics:read')
  dwell(@CurrentUser() user: AuthenticatedUser, @Query() q: ZoneAnalyticsQuery) {
    return this.svc.dwellTimes(this.orgId(user), q);
  }
}
