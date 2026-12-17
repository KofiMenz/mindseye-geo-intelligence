import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  AssetCategory,
  AssetStatus,
} from '../../database/entities/asset.entity';

export class CreateAssetDto {
  @IsString() @MinLength(2) @MaxLength(160)
  name: string;

  @IsString() @MinLength(1) @MaxLength(60)
  assetTag: string;

  @IsOptional() @IsIn(ASSET_CATEGORIES)
  category?: AssetCategory;

  @IsOptional() @IsString()
  description?: string;

  @IsUUID()
  facilityId: string;

  @IsOptional() @IsUUID()
  custodianUserId?: string;

  @IsOptional() @IsUUID()
  spaceId?: string;

  @IsOptional() @IsNumber()
  @Min(-90)
  lastLatitude?: number;

  @IsOptional() @IsNumber()
  @Min(-180)
  lastLongitude?: number;

  @IsOptional() @IsString() @MaxLength(120)
  lastLocationLabel?: string;
}

export class UpdateAssetDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160)
  name?: string;

  @IsOptional() @IsIn(ASSET_CATEGORIES)
  category?: AssetCategory;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsUUID()
  custodianUserId?: string | null;

  @IsOptional() @IsUUID()
  spaceId?: string | null;
}

export class ReportLocationDto {
  @IsOptional() @IsNumber() @Min(-90)
  latitude?: number;

  @IsOptional() @IsNumber() @Min(-180)
  longitude?: number;

  @IsOptional() @IsUUID()
  spaceId?: string | null;

  @IsOptional() @IsString() @MaxLength(120)
  locationLabel?: string;

  @IsOptional() @IsString() @MaxLength(40)
  method?: string; // gps | qr | ble | manual
}

export class ChangeStatusDto {
  @IsIn(ASSET_STATUSES)
  status: AssetStatus;

  @IsOptional() @IsString() @MaxLength(300)
  notes?: string;
}

export class SetCustodianDto {
  @IsUUID()
  userId: string;
}
