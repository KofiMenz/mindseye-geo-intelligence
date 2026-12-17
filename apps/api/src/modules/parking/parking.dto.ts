import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { BAY_STATUSES, BayStatus } from '../../database/entities/parking-bay.entity';
import { ENTRY_METHODS, EntryMethod } from '../../database/entities/parking-session.entity';

export class CreateBayDto {
  @IsString()
  @MaxLength(20)
  bayCode: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  zoneName?: string;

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
  @IsIn(BAY_STATUSES)
  status?: BayStatus;

  @IsOptional()
  @IsBoolean()
  isAccessible?: boolean;

  @IsOptional()
  @IsBoolean()
  isEv?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  capacity?: number;
}

export class UpdateBayDto extends CreateBayDto {}

export class CreateVehicleDto {
  @IsString()
  @MaxLength(20)
  plateNumber: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  make?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  model?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  color?: string;

  @IsOptional()
  @IsBoolean()
  isElectric?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ownerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  ownerPhone?: string;
}

export class StartSessionDto {
  @IsUUID()
  facilityId: string;

  @IsOptional()
  @IsUUID()
  bayId?: string; // omit for auto-assign

  @IsOptional()
  @IsUUID()
  vehicleId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  plateNumber?: string; // register-on-the-fly fallback

  @IsOptional()
  @IsIn(ENTRY_METHODS)
  entryMethod?: EntryMethod;

  @IsOptional()
  @IsBoolean()
  accessibleRequired?: boolean;

  @IsOptional()
  @IsBoolean()
  evRequired?: boolean;
}

export class EndSessionDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  paymentRef?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  provider?: string;
}
