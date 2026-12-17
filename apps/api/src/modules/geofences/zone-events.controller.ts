import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { GeofencesService } from './geofences.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';

@Controller('zone-events')
export class ZoneEventsController {
  constructor(private readonly svc: GeofencesService) {}

  @Get()
  @RequirePermissions('events:read')
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('zoneId') zoneId?: string,
    @Query('facilityId') facilityId?: string,
    @Query('take') take?: string,
  ) {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return this.svc.findEvents(user.orgId, {
      zoneId,
      facilityId,
      take: take ? Number(take) : undefined,
    });
  }
}
