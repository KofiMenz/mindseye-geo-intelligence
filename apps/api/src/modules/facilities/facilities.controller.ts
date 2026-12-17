import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { FacilitiesService } from './facilities.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CreateFacilityDto, UpdateFacilityDto } from './facilities.dto';
import { AuditService } from '../audit/audit.service';

@Controller('facilities')
export class FacilitiesController {
  constructor(
    private readonly svc: FacilitiesService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  @Get()
  @RequirePermissions('facilities:read')
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.findAllFacilities(this.orgId(user));
  }

  @Get(':id')
  @RequirePermissions('facilities:read')
  async findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const facility = await this.svc.findFacility(this.orgId(user), id);
    if (!facility) throw new BadRequestException('Facility not found');
    return facility;
  }

  @Post()
  @RequirePermissions('facilities:write')
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFacilityDto) {
    const facility = await this.svc.createFacility(this.orgId(user), dto);
    await this.audit.log(
      { action: 'facility.create', entityType: 'facility', entityId: facility.id },
      user,
    );
    return facility;
  }

  @Patch(':id')
  @RequirePermissions('facilities:write')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateFacilityDto,
  ) {
    const facility = await this.svc.updateFacility(this.orgId(user), id, dto);
    await this.audit.log(
      { action: 'facility.update', entityType: 'facility', entityId: facility.id },
      user,
    );
    return facility;
  }
}
