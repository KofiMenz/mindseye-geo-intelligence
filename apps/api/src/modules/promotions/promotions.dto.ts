import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  PROMOTION_AUDIENCES,
  PROMOTION_EVENT_TYPES,
  PROMOTION_STATUSES,
  PromotionAudience,
  PromotionEventType,
  PromotionStatus,
} from '../../database/entities/promotion.entity';

export class CreatePromotionDto {
  @IsOptional() @IsUUID()
  facilityId?: string;

  @IsOptional() @IsUUID()
  zoneId?: string;

  @IsString() @MinLength(3) @MaxLength(160)
  title: string;

  @IsOptional() @IsString()
  body?: string;

  @IsOptional() @IsString() @MaxLength(60)
  ctaLabel?: string;

  @IsOptional() @IsString() @MaxLength(500)
  ctaUrl?: string;

  @IsOptional() @IsIn(PROMOTION_AUDIENCES)
  audience?: PromotionAudience;

  @IsDateString()
  startsAt: string;

  @IsDateString()
  endsAt: string;
}

export class UpdatePromotionDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(160)
  title?: string;

  @IsOptional() @IsString()
  body?: string;

  @IsOptional() @IsString() @MaxLength(60)
  ctaLabel?: string;

  @IsOptional() @IsString() @MaxLength(500)
  ctaUrl?: string;

  @IsOptional() @IsIn(PROMOTION_AUDIENCES)
  audience?: PromotionAudience;

  @IsOptional() @IsIn(PROMOTION_STATUSES)
  status?: PromotionStatus;

  @IsOptional() @IsDateString()
  startsAt?: string;

  @IsOptional() @IsDateString()
  endsAt?: string;
}

export class ServePromotionsQuery {
  @IsOptional() @IsUUID()
  facilityId?: string;

  @IsOptional() @Type(() => Number) @IsNumber() @Min(-90) @Max(90)
  latitude?: number;

  @IsOptional() @Type(() => Number) @IsNumber() @Min(-180) @Max(180)
  longitude?: number;
}

export class RecordPromotionEventDto {
  @IsIn(PROMOTION_EVENT_TYPES)
  type: PromotionEventType;

  /** Defaults to the authenticated user's id. */
  @IsOptional() @IsString() @MaxLength(120)
  subjectRef?: string;

  @IsOptional() @IsNumber() @Min(-90) @Max(90)
  latitude?: number;

  @IsOptional() @IsNumber() @Min(-180) @Max(180)
  longitude?: number;
}
