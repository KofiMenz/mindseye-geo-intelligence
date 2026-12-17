import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Facility } from '../../database/entities/facility.entity';
import { Building } from '../../database/entities/building.entity';
import { Floor } from '../../database/entities/floor.entity';
import { Space } from '../../database/entities/space.entity';
import { FacilitiesService } from './facilities.service';
import { FacilitiesController } from './facilities.controller';
import { BuildingsController } from './buildings.controller';
import { FloorsController } from './floors.controller';
import { SpacesController } from './spaces.controller';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Facility, Building, Floor, Space]),
    BillingModule,
  ],
  providers: [FacilitiesService],
  controllers: [
    FacilitiesController,
    BuildingsController,
    FloorsController,
    SpacesController,
  ],
  exports: [FacilitiesService],
})
export class FacilitiesModule {}
