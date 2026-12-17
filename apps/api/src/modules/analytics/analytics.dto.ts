import { IsIn, IsISO8601, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class FootfallQuery {
  @IsOptional() @IsUUID()
  facilityId?: string;

  @IsOptional() @IsISO8601()
  from?: string;

  @IsOptional() @IsISO8601()
  to?: string;

  @IsOptional() @IsIn(['hour', 'day'])
  bucket?: 'hour' | 'day';
}

export class ZoneAnalyticsQuery {
  @IsOptional() @IsUUID()
  facilityId?: string;

  @IsOptional() @IsISO8601()
  from?: string;

  @IsOptional() @IsISO8601()
  to?: string;
}
