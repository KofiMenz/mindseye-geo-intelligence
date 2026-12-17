import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { NAV_EDGE_TYPES, NavEdgeType } from '../../database/entities/nav-edge.entity';

export class CreateNavEdgeDto {
  @IsUUID()
  fromSpaceId: string;

  @IsUUID()
  toSpaceId: string;

  @IsOptional()
  @IsIn(NAV_EDGE_TYPES)
  edgeType?: NavEdgeType;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  weightMeters?: number;

  @IsOptional()
  @IsBoolean()
  bidirectional?: boolean;
}

export class RouteRequestDto {
  @IsUUID()
  fromSpaceId: string;

  @IsUUID()
  toSpaceId: string;
}

export class OutdoorRouteRequestDto {
  @IsNumber()
  fromLat: number;

  @IsNumber()
  fromLng: number;

  @IsNumber()
  toLat: number;

  @IsNumber()
  toLng: number;
}

export class SpacePickerDto {
  @IsOptional()
  @IsUUID()
  spaceId?: string;
}
