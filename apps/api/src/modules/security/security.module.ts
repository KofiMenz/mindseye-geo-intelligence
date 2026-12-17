import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Incident, IncidentNote } from '../../database/entities/incident.entity';
import { EmergencyAlert } from '../../database/entities/emergency-alert.entity';
import { Facility } from '../../database/entities/facility.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { User } from '../../database/entities/user.entity';
import { SecurityService } from './security.service';
import { SecurityController } from './security.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Incident,
      IncidentNote,
      EmergencyAlert,
      Facility,
      GeofenceZone,
      User,
    ]),
  ],
  providers: [SecurityService],
  controllers: [SecurityController],
  exports: [SecurityService],
})
export class SecurityModule {}
