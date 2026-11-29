import { PaymentLinkStatus } from "@prisma/client";
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class UpdatePaymentLinkDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  dueDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(28)
  memo?: string;

  @IsOptional()
  @IsEnum(PaymentLinkStatus)
  status?: PaymentLinkStatus;
}
