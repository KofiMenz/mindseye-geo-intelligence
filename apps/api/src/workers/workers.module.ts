import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZoneEvent } from '../database/entities/zone-event.entity';
import { GeofenceZone } from '../database/entities/geofence-zone.entity';
import { GeofencesModule } from '../modules/geofences/geofences.module';
import { EventsModule } from '../events/events.module';
import { SecurityModule } from '../modules/security/security.module';
import { GeofenceProcessor } from './geofence.processor';

@Module({
  imports: [
    TypeOrmModule.forFeature([ZoneEvent, GeofenceZone]),
    GeofencesModule,
    EventsModule,
    SecurityModule,
  ],
  providers: [GeofenceProcessor],
})
export class WorkersModule {}
