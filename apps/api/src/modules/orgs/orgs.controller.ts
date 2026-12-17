import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { OrgsService } from './orgs.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { InviteUserDto, UpdateOrgDto } from './orgs.dto';
import { AuditService } from '../audit/audit.service';

@Controller('org')
export class OrgsController {
  constructor(
    private readonly orgs: OrgsService,
    private readonly audit: AuditService,
  ) {}

  private requireOrg(user: AuthenticatedUser): string {
    if (!user.orgId) throw new BadRequestException('No organisation context');
    return user.orgId;
  }

  @Get()
  @RequirePermissions('org:read')
  findMe(@CurrentUser() user: AuthenticatedUser) {
    return this.orgs.findById(this.requireOrg(user));
  }

  @Patch()
  @RequirePermissions('org:update')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateOrgDto,
  ) {
    const org = await this.orgs.update(this.requireOrg(user), dto);
    await this.audit.log(
      { action: 'org.update', entityType: 'organisation', entityId: org.id },
      user,
    );
    return org;
  }

  @Get('users')
  @RequirePermissions('users:read')
  listUsers(@CurrentUser() user: AuthenticatedUser) {
    return this.orgs.listUsers(this.requireOrg(user));
  }

  @Post('users')
  @RequirePermissions('users:invite')
  async inviteUser(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InviteUserDto,
  ) {
    const created = await this.orgs.inviteUser(this.requireOrg(user), dto);
    await this.audit.log(
      {
        action: 'user.invite',
        entityType: 'user',
        entityId: created.id,
        metadata: { role: created.role },
      },
      user,
    );
    return created;
  }

  @Patch('users/:id/status')
  @RequirePermissions('users:write')
  async setUserStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
  ) {
    const updated = await this.orgs.setUserActive(
      this.requireOrg(user),
      id,
      Boolean(body.isActive),
      user,
    );
    await this.audit.log(
      {
        action: body.isActive ? 'user.activate' : 'user.deactivate',
        entityType: 'user',
        entityId: id,
      },
      user,
    );
    return updated;
  }
}
