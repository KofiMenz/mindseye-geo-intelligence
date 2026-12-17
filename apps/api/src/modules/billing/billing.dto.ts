import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class SubscribeDto {
  @IsString() @IsNotEmpty() @MaxLength(40)
  planCode: string;

  /** Optional payment provider reference (e.g. mtn_momo, paystack). */
  @IsOptional() @IsString() @MaxLength(120)
  providerRef?: string;
}

export class PayInvoiceDto {
  @IsOptional() @IsString() @MaxLength(30)
  provider?: string;

  @IsOptional() @IsString() @MaxLength(120)
  providerRef?: string;
}
