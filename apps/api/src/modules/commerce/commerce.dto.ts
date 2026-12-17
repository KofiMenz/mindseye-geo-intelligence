import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TENANT_CATEGORIES, TENANT_STATUSES, TenantCategory, TenantStatus } from '../../database/entities/tenant.entity';
import { EVENT_STATUSES, EVENT_TYPES, EventStatus, EventType } from '../../database/entities/facility-event.entity';

export class CreateTenantDto {
  @IsUUID()
  facilityId: string;

  @IsString() @MinLength(2) @MaxLength(200)
  name: string;

  @IsOptional() @IsString() @MaxLength(40)
  unitNumber?: string;

  @IsOptional() @IsIn(TENANT_CATEGORIES)
  category?: TenantCategory;

  @IsOptional() @IsString() @MaxLength(160)
  contactName?: string;

  @IsOptional() @IsString() @MaxLength(30)
  contactPhone?: string;

  @IsOptional() @IsString() @MaxLength(200)
  contactEmail?: string;

  @IsOptional() @IsUUID()
  spaceId?: string;

  @IsOptional() @IsDateString()
  leaseStart?: string;

  @IsOptional() @IsDateString()
  leaseEnd?: string;

  @IsOptional() @IsNumber() @Min(0)
  monthlyRent?: number;

  @IsOptional() @IsString() @MaxLength(10)
  currency?: string;

  @IsOptional() @IsString()
  notes?: string;
}

export class UpdateTenantDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(200)
  name?: string;

  @IsOptional() @IsString() @MaxLength(40)
  unitNumber?: string;

  @IsOptional() @IsIn(TENANT_CATEGORIES)
  category?: TenantCategory;

  @IsOptional() @IsIn(TENANT_STATUSES)
  status?: TenantStatus;

  @IsOptional() @IsString() @MaxLength(160)
  contactName?: string;

  @IsOptional() @IsString() @MaxLength(30)
  contactPhone?: string;

  @IsOptional() @IsString() @MaxLength(200)
  contactEmail?: string;

  @IsOptional() @IsUUID()
  spaceId?: string | null;

  @IsOptional() @IsDateString()
  leaseStart?: string;

  @IsOptional() @IsDateString()
  leaseEnd?: string;

  @IsOptional() @IsNumber() @Min(0)
  monthlyRent?: number;

  @IsOptional() @IsString()
  notes?: string;
}

export class CreateEventDto {
  @IsUUID()
  facilityId: string;

  @IsString() @MinLength(3) @MaxLength(200)
  title: string;

  @IsOptional() @IsIn(EVENT_TYPES)
  type?: EventType;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsString() @MaxLength(160)
  venue?: string;

  @IsDateString()
  startAt: string;

  @IsDateString()
  endAt: string;

  @IsOptional() @IsNumber() @Min(0)
  expectedVisitors?: number;

  @IsOptional() @IsString() @MaxLength(160)
  organizerName?: string;
}

export class UpdateEventDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(200)
  title?: string;

  @IsOptional() @IsIn(EVENT_TYPES)
  type?: EventType;

  @IsOptional() @IsIn(EVENT_STATUSES)
  status?: EventStatus;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsString() @MaxLength(160)
  venue?: string;

  @IsOptional() @IsDateString()
  startAt?: string;

  @IsOptional() @IsDateString()
  endAt?: string;

  @IsOptional() @IsNumber() @Min(0)
  expectedVisitors?: number;

  @IsOptional() @IsString() @MaxLength(160)
  organizerName?: string;
}

export class CreateExhibitorDto {
  @IsString() @MinLength(2) @MaxLength(200)
  name: string;

  @IsOptional() @IsUUID()
  tenantId?: string;

  @IsOptional() @IsString() @MaxLength(40)
  boothNumber?: string;

  @IsOptional() @IsString() @MaxLength(40)
  category?: string;

  @IsOptional() @IsString() @MaxLength(160)
  contactName?: string;

  @IsOptional() @IsString() @MaxLength(30)
  contactPhone?: string;

  @IsOptional() @IsString() @MaxLength(200)
  contactEmail?: string;
}

export class UpdateExhibitorDto {
  @IsOptional() @IsString() @MaxLength(40)
  boothNumber?: string;

  @IsOptional() @IsString() @MaxLength(40)
  category?: string;

  @IsOptional() @IsIn(['applied', 'confirmed', 'checked_in', 'cancelled'])
  status?: string;

  @IsOptional() @IsString() @MaxLength(160)
  contactName?: string;

  @IsOptional() @IsString() @MaxLength(30)
  contactPhone?: string;

  @IsOptional() @IsString() @MaxLength(200)
  contactEmail?: string;
}
