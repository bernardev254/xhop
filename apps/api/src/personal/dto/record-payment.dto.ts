import { PaymentMethod } from "@prisma/client";
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class RecordPersonalPaymentDto {
  @IsString()
  @MinLength(56)
  @MaxLength(56)
  destination!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(24)
  amountUsdc!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  txHash?: string;

  @IsOptional()
  @IsString()
  @MaxLength(28)
  memo?: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;
}
