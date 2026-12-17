import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName: string;

  /** When provided, a new organisation is created and the user becomes org_admin. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  orgName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  orgAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  phone?: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class RefreshDto {
  @IsString()
  refreshToken: string;
}

export class ConsentDto {
  @IsString()
  @MaxLength(60)
  purpose: string;

  @IsBoolean()
  granted: boolean;

  @IsString()
  @MaxLength(20)
  policyVersion: string;
}
