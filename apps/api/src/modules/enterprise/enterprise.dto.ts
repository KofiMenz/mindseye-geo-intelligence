import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateApiKeyDto {
  @IsString() @IsNotEmpty() @MaxLength(120)
  name: string;

  @IsArray() @ArrayMaxSize(50)
  @IsString({ each: true })
  scopes: string[];

  /** Key lifetime in days; omit for no expiry. */
  @IsOptional() @IsNumber() @Min(1) @Max(3650)
  expiresInDays?: number;
}
