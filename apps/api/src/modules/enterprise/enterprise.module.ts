import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKey } from '../../database/entities/api-key.entity';
import { Organisation } from '../../database/entities/organisation.entity';
import {
  Subscription,
  SubscriptionPlan,
} from '../../database/entities/billing.entity';
import { EnterpriseService } from './enterprise.service';
import { EnterpriseController } from './enterprise.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApiKey, Organisation, Subscription, SubscriptionPlan]),
  ],
  providers: [EnterpriseService],
  controllers: [EnterpriseController],
})
export class EnterpriseModule {}
