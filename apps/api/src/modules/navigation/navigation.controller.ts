import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { NavigationService } from './navigation.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CreateNavEdgeDto,
  OutdoorRouteRequestDto,
  RouteRequestDto,
} from './navigation.dto';
import { AuditService } from '../audit/audit.service';

@Controller()
export class NavigationController {
  constructor(
    private readonly svc: NavigationService,
    private readonly audit: AuditService,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  @Get('facilities/:facilityId/nav/spaces')
  @RequirePermissions('facilities:read')
  listSpaces(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
  ) {
    return this.svc.listSpaces(this.orgId(user), facilityId);
  }

  @Get('facilities/:facilityId/nav/edges')
  @RequirePermissions('facilities:read')
  findEdges(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
  ) {
    return this.svc.findEdges(this.orgId(user), facilityId);
  }

  @Post('nav/edges')
  @RequirePermissions('facilities:write')
  async createEdge(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateNavEdgeDto,
  ) {
    const edge = await this.svc.createEdge(this.orgId(user), dto);
    await this.audit.log(
      { action: 'nav_edge.create', entityType: 'nav_edge', entityId: edge.id },
      user,
    );
    return edge;
  }

  @Delete('nav/edges/:id')
  @RequirePermissions('facilities:write')
  async deleteEdge(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.deleteEdge(this.orgId(user), id);
  }

  /** Indoor route between two spaces (Dijkstra over nav_edges). */
  @Post('nav/route')
  @RequirePermissions('facilities:read')
  route(@CurrentUser() user: AuthenticatedUser, @Body() dto: RouteRequestDto) {
    return this.svc.route(this.orgId(user), dto.fromSpaceId, dto.toSpaceId);
  }

  /** Outdoor point-to-point estimate (haversine; road network is Phase 11). */
  @Post('nav/route/outdoor')
  @RequirePermissions('facilities:read')
  outdoorRoute(@Body() dto: OutdoorRouteRequestDto) {
    return this.svc.outdoorRoute(dto.fromLat, dto.fromLng, dto.toLat, dto.toLng);
  }
}
