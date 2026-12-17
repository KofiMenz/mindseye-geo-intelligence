import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Promotion, PromotionEvent } from '../../database/entities/promotion.entity';
import { GeofenceZone } from '../../database/entities/geofence-zone.entity';
import { ConsentRecord } from '../../database/entities/consent-record.entity';
import { PromotionsService } from './promotions.service';
import { PromotionsController } from './promotions.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Promotion, PromotionEvent, GeofenceZone, ConsentRecord])],
  providers: [PromotionsService],
  controllers: [PromotionsController],
})
export class PromotionsModule {}
