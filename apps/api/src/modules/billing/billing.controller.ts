import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { BillingService } from './billing.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PayInvoiceDto, SubscribeDto } from './billing.dto';

@Controller('billing')
export class BillingController {
  constructor(private readonly svc: BillingService) {}

  private orgId(user: AuthenticatedUser): string {
    return user.orgId ?? '';
  }

  @Get('plans')
  @RequirePermissions('billing:read')
  plans() {
    return this.svc.listPlans();
  }

  @Get('subscription')
  @RequirePermissions('billing:read')
  subscription(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.currentSubscription(this.orgId(user));
  }

  @Get('invoices')
  @RequirePermissions('billing:read')
  invoices(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.listInvoices(this.orgId(user));
  }

  @Get('usage')
  @RequirePermissions('billing:read')
  usage(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.usage(this.orgId(user));
  }

  @Post('subscribe')
  @RequirePermissions('billing:write')
  subscribe(@CurrentUser() user: AuthenticatedUser, @Body() dto: SubscribeDto) {
    return this.svc.subscribe(this.orgId(user), dto.planCode, dto.providerRef);
  }

  @Post('cancel')
  @RequirePermissions('billing:write')
  cancel(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.cancel(this.orgId(user));
  }

  @Post('invoices/:id/pay')
  @RequirePermissions('billing:write')
  pay(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PayInvoiceDto,
  ) {
    return this.svc.payInvoice(this.orgId(user), id, dto.provider ?? 'manual', dto.providerRef);
  }
}
