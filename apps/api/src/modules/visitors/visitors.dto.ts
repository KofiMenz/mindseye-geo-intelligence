import { IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateVisitorDto {
  @IsString() @MinLength(2) @MaxLength(200)
  fullName: string;

  @IsString() @MinLength(7) @MaxLength(30)
  phone: string;

  @IsOptional() @IsString() @MaxLength(200)
  email?: string;

  @IsOptional() @IsString() @MaxLength(40)
  idType?: string;

  @IsOptional() @IsString() @MaxLength(80)
  idNumber?: string;

  @IsOptional() @IsString() @MaxLength(200)
  hostName?: string;

  @IsOptional() @IsString() @MaxLength(200)
  purpose?: string;

  @IsOptional() @IsString()
  facilityId?: string;

  @IsOptional() @IsISO8601()
  expectedAt?: string;

  @IsOptional()
  privacyConsent?: boolean;
}

export class UpdateVisitorDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(200)
  fullName?: string;

  @IsOptional() @IsString() @MinLength(7) @MaxLength(30)
  phone?: string;

  @IsOptional() @IsString() @MaxLength(200)
  hostName?: string;

  @IsOptional() @IsString() @MaxLength(200)
  purpose?: string;

  @IsOptional() @IsISO8601()
  expectedAt?: string;
}

export class CheckInDto {
  @IsOptional() @IsString()
  facilityId?: string;

  @IsOptional() @IsString() @MaxLength(20)
  method?: string; // qr | manual | app
}

export class QrCheckInDto {
  @IsString() @MinLength(10) @MaxLength(80)
  token: string;

  @IsOptional() @IsString()
  facilityId?: string;
}
