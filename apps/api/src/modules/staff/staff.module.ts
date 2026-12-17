import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AttendanceRecord,
  StaffProfile,
} from '../../database/entities/staff.entity';
import { ConsentRecord } from '../../database/entities/consent-record.entity';
import { Facility } from '../../database/entities/facility.entity';
import { User } from '../../database/entities/user.entity';
import { StaffService } from './staff.service';
import { StaffController } from './staff.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StaffProfile,
      AttendanceRecord,
      ConsentRecord,
      User,
      Facility,
    ]),
  ],
  providers: [StaffService],
  controllers: [StaffController],
})
export class StaffModule {}
