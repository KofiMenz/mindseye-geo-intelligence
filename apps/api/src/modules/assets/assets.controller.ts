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
import { AssetsService } from './assets.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  ChangeStatusDto,
  CreateAssetDto,
  ReportLocationDto,
  UpdateAssetDto,
} from './assets.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class AssetsController {
  constructor(
    private readonly svc: AssetsService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  @Get('assets')
  @RequirePermissions('assets:read')
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('q') q?: string,
    @Query('take') take?: string,
  ) {
    return this.svc.findAll(this.orgId(user), {
      facilityId,
      status,
      category,
      q,
      take: take ? Number(take) : undefined,
    });
  }

  @Get('assets/:id')
  @RequirePermissions('assets:read')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.findOne(this.orgId(user), id);
  }

  @Get('assets/:id/events')
  @RequirePermissions('assets:read')
  events(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query('take') take?: string,
  ) {
    return this.svc.listEvents(this.orgId(user), id, take ? Number(take) : undefined);
  }

  @Post('assets')
  @RequirePermissions('assets:write')
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAssetDto) {
    const asset = await this.svc.create(this.orgId(user), user, dto);
    await this.audit.log(
      { action: 'asset.create', entityType: 'asset', entityId: asset.id },
      user,
    );
    return asset;
  }

  @Patch('assets/:id')
  @RequirePermissions('assets:write')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateAssetDto,
  ) {
    return this.svc.update(this.orgId(user), id, dto);
  }

  @Post('assets/:id/location')
  @RequirePermissions('assets:write')
  async reportLocation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ReportLocationDto,
  ) {
    const asset = await this.svc.reportLocation(this.orgId(user), id, user, dto);
    await this.audit.log(
      { action: 'asset.location', entityType: 'asset', entityId: id },
      user,
    );
    return asset;
  }

  @Post('assets/:id/status')
  @RequirePermissions('assets:write')
  async changeStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ChangeStatusDto,
  ) {
    const asset = await this.svc.changeStatus(this.orgId(user), id, user, dto);
    await this.audit.log(
      {
        action: 'asset.status',
        entityType: 'asset',
        entityId: id,
        metadata: { status: dto.status },
      },
      user,
    );
    return asset;
  }
}
