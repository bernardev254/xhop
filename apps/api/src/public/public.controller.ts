import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
} from "@nestjs/common";
import { Public } from "../common/decorators/public.decorator";
import { ConfirmPaymentDto } from "./dto/confirm-payment.dto";
import { CreatePublicPaymentDto } from "./dto/create-public-payment.dto";
import { PublicService } from "./public.service";

@Public()
@Controller("public")
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get("payment-links/:publicId")
  link(@Param("publicId") publicId: string) {
    return this.publicService.getLink(publicId);
  }

  @Post("payment-links/:publicId/payments")
  createPayment(
    @Param("publicId") publicId: string,
    @Body() dto: CreatePublicPaymentDto,
  ) {
    return this.publicService.createPayment(publicId, dto);
  }

  @Post("payments/:reference/confirm")
  @HttpCode(200)
  confirm(
    @Param("reference") reference: string,
    @Body() dto: ConfirmPaymentDto,
  ) {
    return this.publicService.confirmPayment(reference, dto);
  }

  @Get("payments/:reference")
  payment(@Param("reference") reference: string) {
    return this.publicService.getPayment(reference);
  }
}
