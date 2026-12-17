import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { PromotionsService } from './promotions.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import {
  CreatePromotionDto,
  RecordPromotionEventDto,
  ServePromotionsQuery,
  UpdatePromotionDto,
} from './promotions.dto';

@Controller('promotions')
export class PromotionsController {
  constructor(private readonly svc: PromotionsService) {}

  private orgId(user: AuthenticatedUser): string {
    return user.orgId ?? '';
  }

  @Get()
  @RequirePermissions('promotions:read')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: string,
  ) {
    return this.svc.list(this.orgId(user), facilityId, status);
  }

  @Post()
  @RequirePermissions('promotions:write')
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePromotionDto) {
    return this.svc.create(this.orgId(user), dto);
  }

  @Patch(':id')
  @RequirePermissions('promotions:write')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePromotionDto,
  ) {
    return this.svc.update(this.orgId(user), id, dto);
  }

  /** Active promos for the caller's current context (subjectRef = user id). */
  @Get('serve')
  @RequirePermissions('promotions:read')
  serve(
    @CurrentUser() user: AuthenticatedUser,
    @Query() q: ServePromotionsQuery,
  ) {
    return this.svc.serve(this.orgId(user), user.id, q);
  }

  @Post(':id/events')
  @RequirePermissions('promotions:read')
  recordEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordPromotionEventDto,
  ) {
    return this.svc.recordEvent(this.orgId(user), id, dto.subjectRef ?? user.id, dto);
  }

  @Get(':id/stats')
  @RequirePermissions('promotions:read')
  stats(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.stats(this.orgId(user), id);
  }
}
