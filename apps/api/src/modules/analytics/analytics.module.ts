import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ZoneEvent } from '../../database/entities/zone-event.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { Visitor } from '../../database/entities/visitor.entity';
import { ParkingSession } from '../../database/entities/parking-session.entity';
import { Incident } from '../../database/entities/incident.entity';
import { EmergencyAlert } from '../../database/entities/emergency-alert.entity';
import { AttendanceRecord } from '../../database/entities/staff.entity';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ZoneEvent,
      GeofenceZone,
      Visitor,
      ParkingSession,
      Incident,
      EmergencyAlert,
      AttendanceRecord,
    ]),
  ],
  providers: [AnalyticsService],
  controllers: [AnalyticsController],
})
export class AnalyticsModule {}
