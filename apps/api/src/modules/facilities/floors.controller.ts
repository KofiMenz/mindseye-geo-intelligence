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
import { CreateFloorDto, UpdateFloorDto } from './facilities.dto';
import { AuditService } from '../audit/audit.service';

@Controller('facilities/:facilityId/buildings/:buildingId/floors')
export class FloorsController {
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
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('buildingId') buildingId: string,
  ) {
    return this.svc.findFloors(this.orgId(user), buildingId);
  }

  @Post()
  @RequirePermissions('facilities:write')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('buildingId') buildingId: string,
    @Body() dto: CreateFloorDto,
  ) {
    const floor = await this.svc.createFloor(this.orgId(user), buildingId, dto);
    await this.audit.log(
      { action: 'floor.create', entityType: 'floor', entityId: floor.id },
      user,
    );
    return floor;
  }

  @Patch(':id')
  @RequirePermissions('facilities:write')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('buildingId') buildingId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFloorDto,
  ) {
    const floor = await this.svc.updateFloor(this.orgId(user), buildingId, id, dto);
    await this.audit.log(
      { action: 'floor.update', entityType: 'floor', entityId: floor.id },
      user,
    );
    return floor;
  }
}
