import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { GeofencesService } from './geofences.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CreateGeofenceZoneDto,
  EvaluateBatchDto,
  EvaluatePointDto,
  UpdateGeofenceZoneDto,
} from './geofences.dto';
import { AuditService } from '../audit/audit.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '../../queue/queue.module';
import type { GeofenceEvaluateJob } from '../../workers/geofence.processor';

@Controller()
export class GeofencesController {
  constructor(
    private readonly svc: GeofencesService,
    private readonly audit: AuditService,
    @InjectQueue(QUEUE_NAMES.GEOFENCE_EVENTS)
    private readonly geofenceQueue: Queue<GeofenceEvaluateJob>,
  ) {}

  private orgId(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  @Get('geofences')
  @RequirePermissions('geofences:read')
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
  ) {
    return this.svc.findAll(this.orgId(user), facilityId);
  }

  @Get('geofences/:id')
  @RequirePermissions('geofences:read')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.findOne(this.orgId(user), id);
  }

  @Post('facilities/:facilityId/geofences')
  @RequirePermissions('geofences:write')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('facilityId') facilityId: string,
    @Body() dto: CreateGeofenceZoneDto,
  ) {
    const zone = await this.svc.create(this.orgId(user), facilityId, dto);
    await this.audit.log(
      { action: 'geofence.create', entityType: 'geofence_zone', entityId: zone.id },
      user,
    );
    return zone;
  }

  @Patch('geofences/:id')
  @RequirePermissions('geofences:write')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateGeofenceZoneDto,
  ) {
    const zone = await this.svc.update(this.orgId(user), id, dto);
    await this.audit.log(
      { action: 'geofence.update', entityType: 'geofence_zone', entityId: zone.id },
      user,
    );
    return zone;
  }

  @Delete('geofences/:id')
  @RequirePermissions('geofences:delete')
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const result = await this.svc.remove(this.orgId(user), id);
    await this.audit.log(
      { action: 'geofence.delete', entityType: 'geofence_zone', entityId: id },
      user,
    );
    return result;
  }

  /** Real-time outdoor geofence evaluation for mobile/web clients. */
  @Post('geofences/evaluate')
  @RequirePermissions('events:read')
  evaluate(@CurrentUser() user: AuthenticatedUser, @Body() dto: EvaluatePointDto) {
    return this.svc.evaluatePoint(this.orgId(user), dto);
  }

  @Post('geofences/evaluate/batch')
  @RequirePermissions('events:read')
  evaluateBatch(@CurrentUser() user: AuthenticatedUser, @Body() dto: EvaluateBatchDto) {
    return this.svc.evaluateBatch(this.orgId(user), dto.points);
  }

  /**
   * Enqueue GPS fixes for asynchronous evaluation: PostGIS containment,
   * enter/exit transition detection (Redis presence state), ZoneEvent
   * persistence and WebSocket broadcast to the org room.
   */
  @Post('geofences/track')
  @RequirePermissions('events:write')
  async track(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: EvaluatePointDto,
  ) {
    const orgId = this.orgId(user);
    await this.geofenceQueue.add('evaluate', {
      orgId,
      points: [dto],
    });
    return { queued: 1 };
  }

  @Post('geofences/track/batch')
  @RequirePermissions('events:write')
  async trackBatch(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: EvaluateBatchDto,
  ) {
    const orgId = this.orgId(user);
    // Chunk to keep job payloads bounded
    for (let i = 0; i < dto.points.length; i += 100) {
      await this.geofenceQueue.add('evaluate', {
        orgId,
        points: dto.points.slice(i, i + 100),
      });
    }
    return { queued: dto.points.length };
  }

  /** Record a presence/entry event for a zone (called after evaluation confirms containment). */
  @Post('geofences/:id/events')
  @RequirePermissions('events:write')
  recordEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') zoneId: string,
    @Body() dto: EvaluatePointDto,
  ) {
    return this.svc.recordPresence(this.orgId(user), dto, zoneId, 'presence');
  }
}
