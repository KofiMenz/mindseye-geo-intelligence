import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZoneEvent } from '../database/entities/zone-event.entity';
import { GeofenceZone } from '../database/entities/geofence-zone.entity';
import { GeofencesModule } from '../modules/geofences/geofences.module';
import { EventsModule } from '../events/events.module';
import { GeofenceProcessor } from './geofence.processor';

@Module({
  imports: [
    TypeOrmModule.forFeature([ZoneEvent, GeofenceZone]),
    GeofencesModule,
    EventsModule,
  ],
  providers: [GeofenceProcessor],
})
export class WorkersModule {}
