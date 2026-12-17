import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { BEACON_TYPES, BeaconType } from '../../database/entities/positioning-beacon.entity';

export class CreateBeaconDto {
  @IsIn(BEACON_TYPES)
  beaconType: BeaconType;

  @IsString()
  @MaxLength(255)
  ref: string;

  @IsString()
  @MaxLength(160)
  name: string;

  @IsOptional()
  @IsUUID()
  floorId?: string;

  @IsOptional()
  @IsNumber()
  posX?: number;

  @IsOptional()
  @IsNumber()
  posY?: number;

  @IsOptional()
  @IsInt()
  @Min(-120)
  @Max(0)
  txPower?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBeaconDto extends CreateBeaconDto {}

export class BeaconSightingDto {
  /** QR payload, BLE UUID, Wi-Fi BSSID or UWB address seen by the device. */
  @IsString()
  @MaxLength(255)
  ref: string;

  @IsOptional()
  @IsInt()
  @Min(-120)
  @Max(0)
  rssi?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  beaconType?: string;
}

export class PositioningReportDto {
  @IsString()
  @MaxLength(120)
  subjectId: string;

  /** Device-reported facility context (validated against org). */
  @IsUUID()
  facilityId: string;

  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => BeaconSightingDto)
  sightings: BeaconSightingDto[];
}

export class QrCheckInDto {
  @IsString()
  @MaxLength(255)
  qrPayload: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subjectId?: string;
}
