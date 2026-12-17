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
import { CreateBuildingDto, UpdateBuildingDto } from './facilities.dto';
import { AuditService } from '../audit/audit.service';

@Controller('facilities/:facilityId/buildings')
export class BuildingsController {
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
  findAll(@CurrentUser() user: AuthenticatedUser, @Param('facilityId') facilityId: string) {
    return this.svc.findBuildings(this.orgId(user), facilityId);
  }

  @Post()
  @RequirePermissions('facilities:write')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
    @Body() dto: CreateBuildingDto,
  ) {
    const building = await this.svc.createBuilding(this.orgId(user), facilityId, dto);
    await this.audit.log(
      { action: 'building.create', entityType: 'building', entityId: building.id },
      user,
    );
    return building;
  }

  @Patch(':id')
  @RequirePermissions('facilities:write')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBuildingDto,
  ) {
    const building = await this.svc.updateBuilding(this.orgId(user), facilityId, id, dto);
    await this.audit.log(
      { action: 'building.update', entityType: 'building', entityId: building.id },
      user,
    );
    return building;
  }
}
