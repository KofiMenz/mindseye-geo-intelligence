import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NavEdge } from '../../database/entities/nav-edge.entity';
import { Space } from '../../database/entities/space.entity';
import { Floor } from '../../database/entities/floor.entity';
import { Building } from '../../database/entities/building.entity';
import { Facility } from '../../database/entities/facility.entity';
import { NavigationService } from './navigation.service';
import { NavigationController } from './navigation.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([NavEdge, Space, Floor, Building, Facility]),
  ],
  providers: [NavigationService],
  controllers: [NavigationController],
})
export class NavigationModule {}
