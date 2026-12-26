import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { LessThanOrEqual, Repository } from 'typeorm';
import {
  Subscription,
  SubscriptionInvoice,
} from '../database/entities/billing.entity';
import { QUEUE_NAMES } from '../queue/queue.module';
import { BillingService } from '../modules/billing/billing.service';

const RENEWAL_JOB = 'renewal-cycle';
const EVERY_HOUR = 60 * 60 * 1000;

/**
 * Hourly billing cycle: subscriptions whose paid/trial period has ended are
 * moved to `past_due` and issued a renewal invoice. Paying that invoice
 * reactivates the subscription (handled by BillingService.payInvoice).
 */
@Processor(QUEUE_NAMES.BILLING)
export class BillingProcessor extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(BillingProcessor.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.BILLING)
    private readonly queue: Queue,
    @InjectRepository(Subscription)
    private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(SubscriptionInvoice)
    private readonly invoices: Repository<SubscriptionInvoice>,
    private readonly billing: BillingService,
  ) {
    super();
  }

  async onModuleInit() {
    await this.queue.add(
      RENEWAL_JOB,
      {},
      {
        repeat: { every: EVERY_HOUR },
        jobId: RENEWAL_JOB,
        removeOnComplete: 10,
        removeOnFail: 50,
      },
    );
  }

  async process(job: {
    name: string;
    data?: { invoiceId?: string; provider?: string; providerRef?: string };
  }): Promise<void> {
    // Simulated/async provider callback — settles a pending invoice.
    if (job.name === 'settle-invoice' && job.data?.invoiceId) {
      await this.billing.settleInvoice(
        job.data.invoiceId,
        job.data.provider ?? 'sandbox_momo',
        job.data.providerRef,
      );
      this.logger.log(`Settled invoice ${job.data.invoiceId} via ${job.data.provider}`);
      return;
    }
    if (job.name !== RENEWAL_JOB) return;
    await this.runRenewalCycle();
  }

  private async runRenewalCycle() {
    const now = new Date();
    const expired = await this.subscriptions.find({
      where: [
        { status: 'active' as never, currentPeriodEnd: LessThanOrEqual(now) },
        { status: 'trialing' as never, currentPeriodEnd: LessThanOrEqual(now) },
      ],
      relations: { plan: true },
    });

    for (const sub of expired) {
      // Skip if a renewal invoice for this period is already open.
      const existing = await this.invoices.findOne({
        where: { subscriptionId: sub.id, status: 'open' as never },
      });
      if (existing) {
        await this.subscriptions.update(sub.id, { status: 'past_due' as never });
        continue;
      }
      const periodStart = sub.currentPeriodEnd;
      const periodEnd = new Date(periodStart.getTime() + 30 * 86_400_000);
      await this.invoices.save(
        this.invoices.create({
          orgId: sub.orgId,
          subscriptionId: sub.id,
          number: `INV-${Date.now().toString(36).toUpperCase()}-${sub.id.slice(0, 4)}`,
          amountMinor: sub.plan?.priceMinor ?? 0,
          currency: sub.plan?.currency ?? 'GHS',
          interval: sub.plan?.interval ?? 'month',
          status: 'open',
          periodStart,
          periodEnd,
          issuedAt: now,
        }),
      );
      await this.subscriptions.update(sub.id, {
        status: 'past_due' as never,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      });
      this.logger.log(`Subscription ${sub.id} → past_due, renewal invoice issued`);
    }
    if (expired.length) {
      this.logger.log(`Renewal cycle processed ${expired.length} subscription(s)`);
    }
  }
}
