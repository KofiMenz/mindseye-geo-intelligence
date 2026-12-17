import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { EnterpriseService } from './enterprise.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CreateApiKeyDto } from './enterprise.dto';

@Controller('enterprise')
export class EnterpriseController {
  constructor(private readonly svc: EnterpriseService) {}

  private orgId(user: AuthenticatedUser): string {
    return user.orgId ?? '';
  }

  @Get('keys')
  @RequirePermissions('enterprise:read')
  listKeys(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.listKeys(this.orgId(user));
  }

  @Post('keys')
  @RequirePermissions('enterprise:write')
  createKey(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateApiKeyDto) {
    return this.svc.createKey(this.orgId(user), dto.name, dto.scopes, dto.expiresInDays);
  }

  @Delete('keys/:id')
  @RequirePermissions('enterprise:write')
  revokeKey(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.revokeKey(this.orgId(user), id);
  }

  @Post('keys/:id/rotate')
  @RequirePermissions('enterprise:write')
  rotateKey(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.rotateKey(this.orgId(user), id);
  }

  /**
   * Machine-to-machine introspection. Authenticates via `x-api-key` header
   * (not JWT) — returns org identity, key scopes and subscription plan.
   */
  @Public()
  @Get('whoami')
  async whoami(@Headers('x-api-key') apiKey?: string) {
    if (!apiKey) throw new UnauthorizedException('Missing x-api-key header');
    const resolved = await this.svc.resolveKey(apiKey);
    if (!resolved) throw new UnauthorizedException('Invalid or revoked API key');
    return this.svc.whoami(resolved);
  }
}
