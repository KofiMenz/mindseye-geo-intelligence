import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PositioningBeacon } from '../../database/entities/positioning-beacon.entity';
import { PositioningEvent } from '../../database/entities/positioning-event.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { Facility } from '../../database/entities/facility.entity';
import { QUEUE_NAMES } from '../../queue/queue.module';
import { IndoorService } from './indoor.service';
import { IndoorController } from './indoor.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PositioningBeacon,
      PositioningEvent,
      GeofenceZone,
      Facility,
    ]),
    BullModule.registerQueue({ name: QUEUE_NAMES.GEOFENCE_EVENTS }),
  ],
  providers: [IndoorService],
  controllers: [IndoorController],
})
export class IndoorModule {}
