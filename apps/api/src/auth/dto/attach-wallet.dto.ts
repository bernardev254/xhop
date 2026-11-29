import { IsString } from "class-validator";

export class AttachWalletDto {
  @IsString()
  stellarPublicKey!: string;
}
