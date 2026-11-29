import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateContactDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsString()
  @MinLength(56)
  @MaxLength(56)
  stellarAddress!: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
