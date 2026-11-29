import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { AuthUser } from "../common/types/auth-user";
import { CreateMerchantStaffDto } from "./dto/create-staff.dto";
import { CreatePaymentLinkDto } from "./dto/create-payment-link.dto";
import { ListPaymentsDto } from "./dto/list-payments.dto";
import { ReportQueryDto } from "./dto/report-query.dto";
import { UpdatePaymentLinkDto } from "./dto/update-payment-link.dto";
import { MerchantService } from "./merchant.service";

@Roles(UserRole.MERCHANT_OWNER, UserRole.MERCHANT_STAFF)
@Controller("merchant")
export class MerchantController {
  constructor(private readonly merchant: MerchantService) {}

  @Get("overview")
  overview(@CurrentUser() user: AuthUser) {
    return this.merchant.overview(user);
  }

  @Get("balance")
  balance(@CurrentUser() user: AuthUser) {
    return this.merchant.balance(user);
  }

  @Get("payment-links")
  links(@CurrentUser() user: AuthUser) {
    return this.merchant.listLinks(user);
  }

  @Post("payment-links")
  createLink(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePaymentLinkDto,
  ) {
    return this.merchant.createLink(user, dto);
  }

  @Patch("payment-links/:id")
  updateLink(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdatePaymentLinkDto,
  ) {
    return this.merchant.updateLink(user, id, dto);
  }

  @Get("payments")
  payments(@CurrentUser() user: AuthUser, @Query() query: ListPaymentsDto) {
    return this.merchant.listPayments(user, query);
  }

  @Get("reports")
  reports(@CurrentUser() user: AuthUser, @Query() query: ReportQueryDto) {
    return this.merchant.reports(user, query);
  }

  @Get("team")
  team(@CurrentUser() user: AuthUser) {
    return this.merchant.team(user);
  }

  @Roles(UserRole.MERCHANT_OWNER)
  @Post("team")
  createStaff(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateMerchantStaffDto,
  ) {
    return this.merchant.createStaff(user, dto);
  }
}
