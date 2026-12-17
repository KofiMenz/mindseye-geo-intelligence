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
import { BulkCreateSpacesDto, CreateSpaceDto } from './facilities.dto';
import { AuditService } from '../audit/audit.service';

@Controller('floors/:floorId/spaces')
export class SpacesController {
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
  findAll(@CurrentUser() user: AuthenticatedUser, @Param('floorId') floorId: string) {
    return this.svc.findSpaces(this.orgId(user), floorId);
  }

  @Post()
  @RequirePermissions('facilities:write')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('floorId') floorId: string,
    @Body() dto: CreateSpaceDto,
  ) {
    const space = await this.svc.createSpace(this.orgId(user), floorId, dto);
    await this.audit.log(
      { action: 'space.create', entityType: 'space', entityId: space.id },
      user,
    );
    return space;
  }

  @Post('bulk')
  @RequirePermissions('facilities:write')
  async createBulk(
    @CurrentUser() user: AuthenticatedUser,
    @Param('floorId') floorId: string,
    @Body() dto: BulkCreateSpacesDto,
  ) {
    const spaces = await this.svc.createSpacesBulk(this.orgId(user), floorId, dto.spaces);
    await this.audit.log(
      {
        action: 'space.bulk_create',
        entityType: 'space',
        metadata: { floorId, count: spaces.length },
      },
      user,
    );
    return spaces;
  }

  @Patch(':id')
  @RequirePermissions('facilities:write')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('floorId') floorId: string,
    @Param('id') id: string,
    @Body() dto: Partial<CreateSpaceDto>,
  ) {
    const space = await this.svc.updateSpace(this.orgId(user), floorId, id, dto);
    await this.audit.log(
      { action: 'space.update', entityType: 'space', entityId: space.id },
      user,
    );
    return space;
  }
}
