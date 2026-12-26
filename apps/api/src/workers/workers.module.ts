import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZoneEvent } from '../database/entities/zone-event.entity';
import { GeofenceZone } from '../database/entities/geofence-zone.entity';
import {
  Subscription,
  SubscriptionInvoice,
} from '../database/entities/billing.entity';
import { QUEUE_NAMES } from '../queue/queue.module';
import { GeofencesModule } from '../modules/geofences/geofences.module';
import { EventsModule } from '../events/events.module';
import { SecurityModule } from '../modules/security/security.module';
import { BillingModule } from '../modules/billing/billing.module';
import { GeofenceProcessor } from './geofence.processor';
import { BillingProcessor } from './billing.processor';

@Module({
  imports: [
    TypeOrmModule.forFeature([ZoneEvent, GeofenceZone, Subscription, SubscriptionInvoice]),
    BullModule.registerQueue({ name: QUEUE_NAMES.BILLING }),
    GeofencesModule,
    EventsModule,
    SecurityModule,
    BillingModule,
  ],
  providers: [GeofenceProcessor, BillingProcessor],
})
export class WorkersModule {}
