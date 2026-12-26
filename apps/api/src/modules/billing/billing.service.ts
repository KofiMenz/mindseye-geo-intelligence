import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { randomBytes } from 'crypto';
import { QUEUE_NAMES } from '../../queue/queue.module';
import {
  Subscription,
  SubscriptionInvoice,
  SubscriptionPlan,
} from '../../database/entities/billing.entity';
import { Facility } from '../../database/entities/facility.entity';
import { User } from '../../database/entities/user.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';

const DAY_MS = 86_400_000;

const DEFAULT_PLANS = [
  {
    code: 'starter',
    name: 'Starter',
    description: 'Single facility, small teams.',
    priceMinor: 0,
    currency: 'GHS',
    interval: 'month' as const,
    maxFacilities: 1,
    maxUsers: 5,
    maxZones: 10,
    features: ['geofencing', 'parking'],
  },
  {
    code: 'growth',
    name: 'Growth',
    description: 'Multiple facilities with analytics and commerce tools.',
    priceMinor: 45000, // GHS 450.00
    currency: 'GHS',
    interval: 'month' as const,
    maxFacilities: 5,
    maxUsers: 50,
    maxZones: 100,
    features: ['geofencing', 'parking', 'analytics', 'commerce', 'security'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    description: 'Unlimited scale, API access and dedicated support.',
    priceMinor: 250000, // GHS 2,500.00
    currency: 'GHS',
    interval: 'month' as const,
    maxFacilities: 1000,
    maxUsers: 10000,
    maxZones: 10000,
    features: ['geofencing', 'parking', 'analytics', 'commerce', 'security', 'enterprise_api', 'priority_support'],
  },
];

@Injectable()
export class BillingService implements OnModuleInit {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly plans: Repository<SubscriptionPlan>,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(SubscriptionInvoice)
    private readonly invoices: Repository<SubscriptionInvoice>,
    @InjectRepository(Facility)
    private readonly facilities: Repository<Facility>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(GeofenceZone)
    private readonly zones: Repository<GeofenceZone>,
    private readonly dataSource: DataSource,
    @InjectQueue(QUEUE_NAMES.BILLING)
    private readonly billingQueue: Queue,
  ) {}

  async onModuleInit() {
    const count = await this.plans.count();
    if (count === 0) {
      await this.plans.save(DEFAULT_PLANS.map((p) => this.plans.create(p)));
      this.logger.log(`Seeded ${DEFAULT_PLANS.length} subscription plans`);
    }
  }

  listPlans() {
    return this.plans.find({ where: { isActive: true }, order: { priceMinor: 'ASC' } });
  }

  async currentSubscription(orgId: string) {
    const sub = await this.subscriptions.findOne({
      where: { orgId },
      relations: { plan: true },
      order: { createdAt: 'DESC' },
    });
    if (!sub) return null;
    return { ...sub, plan: sub.plan };
  }

  /** Active (or trialing, unexpired) subscription for the org, if any. */
  async activeSubscription(orgId: string): Promise<Subscription | null> {
    const subs = await this.subscriptions.find({
      where: [{ orgId, status: 'active' as never }, { orgId, status: 'trialing' as never }],
      relations: { plan: true },
      order: { createdAt: 'DESC' },
    });
    const now = new Date();
    return subs.find((s) => s.currentPeriodEnd > now) ?? null;
  }

  /** Org's effective plan — falls back to the free starter-tier limits. */
  async effectivePlan(orgId: string): Promise<SubscriptionPlan> {
    const sub = await this.activeSubscription(orgId);
    if (sub?.plan) return sub.plan;
    const starter = await this.plans.findOne({ where: { code: 'starter' } });
    if (starter) return starter;
    // Ultimate fallback if plans table is somehow empty.
    return this.plans.create({
      code: 'starter',
      name: 'Starter',
      priceMinor: 0,
      maxFacilities: 1,
      maxUsers: 5,
      maxZones: 10,
      features: [],
    });
  }

  async subscribe(orgId: string, planCode: string, providerRef?: string) {
    const plan = await this.plans.findOne({ where: { code: planCode, isActive: true } });
    if (!plan) throw new NotFoundException(`Plan '${planCode}' not found`);

    const existing = await this.activeSubscription(orgId);
    if (existing?.planId === plan.id) {
      throw new BadRequestException('Organisation is already on this plan');
    }

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * DAY_MS);

    const sub = await this.dataSource.transaction(async (em) => {
      // Cancel any prior active sub so only one is live.
      await em.update(
        Subscription,
        { orgId, status: 'active' as never },
        { status: 'cancelled' as never, cancelledAt: now },
      );
      const saved = await em.save(
        em.create(Subscription, {
          orgId,
          planId: plan.id,
          status: plan.priceMinor === 0 ? 'active' : 'trialing',
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          provider: 'manual',
          providerRef: providerRef ?? null,
        }),
      );
      await em.save(
        em.create(SubscriptionInvoice, {
          orgId,
          subscriptionId: saved.id,
          number: `INV-${Date.now().toString(36).toUpperCase()}`,
          amountMinor: plan.priceMinor,
          currency: plan.currency,
          interval: plan.interval,
          status: 'open',
          periodStart: now,
          periodEnd,
          issuedAt: now,
        }),
      );
      return saved;
    });

    return this.subscriptions.findOne({ where: { id: sub.id }, relations: { plan: true } });
  }

  async cancel(orgId: string) {
    const sub = await this.activeSubscription(orgId);
    if (!sub) throw new NotFoundException('No active subscription');
    await this.subscriptions.update(sub.id, {
      status: 'cancelled' as never,
      cancelledAt: new Date(),
    });
    return { cancelled: true, effectiveUntil: sub.currentPeriodEnd };
  }

  async listInvoices(orgId: string) {
    return this.invoices.find({
      where: { orgId },
      relations: { subscription: { plan: true } },
      order: { issuedAt: 'DESC' },
      take: 100,
    });
  }

  /**
   * Record payment for an invoice.
   *
   * Provider 'sandbox_momo' simulates an async mobile-money charge: a
   * provider reference is issued immediately, a "prompt" is sent to the
   * payer, and a delayed BullMQ job settles the invoice ~8s later — the
   * same shape a real MoMo/Paystack callback integration will have.
   * Any other provider value settles immediately (manual/bank transfer).
   */
  async payInvoice(orgId: string, invoiceId: string, provider = 'manual', providerRef?: string) {
    const invoice = await this.invoices.findOne({
      where: { id: invoiceId, orgId },
      relations: { subscription: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.status === 'paid') throw new BadRequestException('Invoice already paid');
    if (invoice.status === 'void') throw new BadRequestException('Invoice is void');

    if (provider === 'sandbox_momo') {
      const ref = providerRef ?? `SANDBOX-${randomBytes(4).toString('hex').toUpperCase()}`;
      await this.billingQueue.add(
        'settle-invoice',
        { invoiceId: invoice.id, provider, providerRef: ref },
        { delay: 8_000, removeOnComplete: 20, removeOnFail: 50 },
      );
      return { ...invoice, paymentStatus: 'processing', providerRef: ref };
    }

    return this.settleInvoice(invoice.id, provider, providerRef);
  }

  /**
   * Settle an open invoice as paid (called directly for manual payments and
   * by the billing worker for simulated/real provider callbacks).
   */
  async settleInvoice(invoiceId: string, provider: string, providerRef?: string) {
    const invoice = await this.invoices.findOne({
      where: { id: invoiceId },
      relations: { subscription: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.status !== 'open') return invoice;

    const now = new Date();
    await this.invoices.update(invoice.id, {
      status: 'paid' as never,
      paidAt: now,
      provider,
      providerRef: providerRef ?? null,
    });

    // Payment activates trialing subs and reactivates past_due renewals,
    // adopting the invoice's billing period.
    const sub = invoice.subscription;
    if (sub && (sub.status === 'trialing' || sub.status === 'past_due')) {
      await this.subscriptions.update(sub.id, {
        status: 'active' as never,
        provider,
        providerRef: providerRef ?? null,
        currentPeriodStart: invoice.periodStart,
        currentPeriodEnd: invoice.periodEnd,
      });
    }
    return this.invoices.findOne({ where: { id: invoice.id } });
  }

  /** Current usage vs plan limits for capacity checks and the billing UI. */
  async usage(orgId: string) {
    const plan = await this.effectivePlan(orgId);
    const [facilityCount, userCount, zoneCount] = await Promise.all([
      this.facilities.count({ where: { orgId } }),
      this.users.count({ where: { orgId } }),
      this.zones.count({ where: { orgId } }),
    ]);
    return {
      plan: { code: plan.code, name: plan.name, features: plan.features },
      limits: {
        maxFacilities: plan.maxFacilities,
        maxUsers: plan.maxUsers,
        maxZones: plan.maxZones,
      },
      usage: { facilities: facilityCount, users: userCount, zones: zoneCount },
      subscription: await this.currentSubscription(orgId),
    };
  }

  async assertCapacity(
    orgId: string,
    resource: 'facilities' | 'users' | 'zones',
  ) {
    const plan = await this.effectivePlan(orgId);
    const limitKey =
      resource === 'facilities' ? 'maxFacilities' : resource === 'users' ? 'maxUsers' : 'maxZones';
    const repo =
      resource === 'facilities'
        ? this.facilities
        : resource === 'users'
          ? this.users
          : this.zones;
    const count = await repo.count({ where: { orgId } as never });
    const limit = plan[limitKey];
    if (count >= limit) {
      throw new BadRequestException(
        `Plan '${plan.code}' limit reached for ${resource} (${count}/${limit}). Upgrade your subscription.`,
      );
    }
  }
}
