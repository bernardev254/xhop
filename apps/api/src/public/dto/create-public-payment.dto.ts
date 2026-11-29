import { PaymentMethod, PaymentRail } from "@prisma/client";
import { IsEnum, IsOptional, IsString } from "class-validator";

export class CreatePublicPaymentDto {
  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;

  @IsOptional()
  @IsEnum(PaymentRail)
  rail?: PaymentRail;

  @IsOptional()
  @IsString()
  payerAddress?: string;
}
