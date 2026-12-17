import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { ZoneEvent } from '../../database/entities/zone-event.entity';
import { Facility } from '../../database/entities/facility.entity';
import { GeofencesService } from './geofences.service';
import { GeofencesController } from './geofences.controller';
import { ZoneEventsController } from './zone-events.controller';

@Module({
  imports: [TypeOrmModule.forFeature([GeofenceZone, ZoneEvent, Facility])],
  providers: [GeofencesService],
  controllers: [GeofencesController, ZoneEventsController],
  exports: [GeofencesService],
})
export class GeofencesModule {}
