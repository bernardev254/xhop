import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreatePaymentLinkDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(24)
  amountUsdc!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  dueDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(28)
  memo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  localCurrency?: string;
}
