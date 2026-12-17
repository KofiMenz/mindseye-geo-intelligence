import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  GEOFENCE_ZONE_TYPES,
  GeofenceZoneType,
  ZONE_ALERT_MODES,
  ZoneAlertMode,
} from '@mindseye/shared';

export class CreateGeofenceZoneDto {
  @IsString()
  @MaxLength(160)
  name: string;

  @IsIn(GEOFENCE_ZONE_TYPES)
  zoneType: GeofenceZoneType;

  @IsOptional()
  @IsIn(ZONE_ALERT_MODES)
  alertMode?: ZoneAlertMode;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsUUID()
  buildingId?: string;

  @IsOptional()
  @IsUUID()
  floorId?: string;

  // Outdoor GPS
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  centerLatitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  centerLongitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50000)
  radiusMeters?: number;

  @IsOptional()
  @IsObject()
  polygonGeoJson?: Record<string, unknown>;

  // Indoor anchors
  @IsOptional()
  @IsString()
  @MaxLength(255)
  anchorRef?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400)
  minDwellSeconds?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  /** Restricted access level — entering raises a security incident. */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  restrictedLevel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  restrictionNote?: string;
}

export class UpdateGeofenceZoneDto extends CreateGeofenceZoneDto {}

export class EvaluatePointDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subjectId?: string;

  @IsOptional()
  @IsUUID()
  facilityId?: string;
}

export class EvaluateBatchDto {
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => EvaluatePointDto)
  points: EvaluatePointDto[];
}
