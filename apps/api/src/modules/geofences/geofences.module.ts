import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QUEUE_NAMES } from '../../queue/queue.module';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { ZoneEvent } from '../../database/entities/zone-event.entity';
import { Facility } from '../../database/entities/facility.entity';
import { GeofencesService } from './geofences.service';
import { GeofencesController } from './geofences.controller';
import { ZoneEventsController } from './zone-events.controller';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([GeofenceZone, ZoneEvent, Facility]),
    BullModule.registerQueue({ name: QUEUE_NAMES.GEOFENCE_EVENTS }),
    BillingModule,
  ],
  providers: [GeofencesService],
  controllers: [GeofencesController, ZoneEventsController],
  exports: [GeofencesService],
})
export class GeofencesModule {}
