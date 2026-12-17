import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { FACILITY_TYPES, FacilityType } from '@mindseye/shared';
import { SPACE_TYPES, SpaceType } from '../../database/entities/space.entity';

export class CreateFacilityDto {
  @IsString()
  @MaxLength(200)
  name: string;

  @IsIn(FACILITY_TYPES)
  type: FacilityType;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  country?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  timezone?: string;
}

export class UpdateFacilityDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsIn(FACILITY_TYPES)
  type?: FacilityType;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  country?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  timezone?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  parkingHourlyRate?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateBuildingDto {
  @IsString()
  @MaxLength(160)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  code?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  floorCount?: number;

  @IsOptional()
  @IsObject()
  outlineGeoJson?: Record<string, unknown>;
}

export class UpdateBuildingDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  code?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  floorCount?: number;

  @IsOptional()
  @IsObject()
  outlineGeoJson?: Record<string, unknown>;
}

export class CreateFloorDto {
  @IsInt()
  @Min(-10)
  @Max(300)
  level: number;

  @IsString()
  @MaxLength(80)
  name: string;

  @IsOptional()
  @IsObject()
  outlineGeoJson?: Record<string, unknown>;
}

export class UpdateFloorDto extends CreateFloorDto {}

export class CreateSpaceDto {
  @IsString()
  @MaxLength(160)
  name: string;

  @IsIn(SPACE_TYPES)
  spaceType: SpaceType;

  @IsOptional()
  @IsObject()
  geometryGeoJson?: Record<string, unknown>;

  @IsOptional()
  @IsNumber()
  @Min(0)
  areaSqm?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacity?: number;
}

export class BulkCreateSpacesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSpaceDto)
  spaces: CreateSpaceDto[];
}
