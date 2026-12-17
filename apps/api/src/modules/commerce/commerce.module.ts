import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tenant } from '../../database/entities/tenant.entity';
import { FacilityEvent, Exhibitor } from '../../database/entities/facility-event.entity';
import { Facility } from '../../database/entities/facility.entity';
import { User } from '../../database/entities/user.entity';
import { CommerceService } from './commerce.service';
import { CommerceController } from './commerce.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tenant, FacilityEvent, Exhibitor, Facility, User]),
  ],
  providers: [CommerceService],
  controllers: [CommerceController],
})
export class CommerceModule {}
