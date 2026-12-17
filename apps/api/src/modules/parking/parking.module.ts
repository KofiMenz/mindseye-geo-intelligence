import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParkingBay } from '../../database/entities/parking-bay.entity';
import { Vehicle } from '../../database/entities/vehicle.entity';
import { ParkingSession } from '../../database/entities/parking-session.entity';
import { Payment } from '../../database/entities/payment.entity';
import { Facility } from '../../database/entities/facility.entity';
import { ParkingService } from './parking.service';
import { ParkingController } from './parking.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ParkingBay,
      Vehicle,
      ParkingSession,
      Payment,
      Facility,
    ]),
  ],
  providers: [ParkingService],
  controllers: [ParkingController],
})
export class ParkingModule {}
