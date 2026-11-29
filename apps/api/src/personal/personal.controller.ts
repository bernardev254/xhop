import { Body, Controller, Get, Post } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { AuthUser } from "../common/types/auth-user";
import { AttachWalletDto } from "../auth/dto/attach-wallet.dto";
import { AuthService } from "../auth/auth.service";
import { CreateContactDto } from "./dto/create-contact.dto";
import { RecordPersonalPaymentDto } from "./dto/record-payment.dto";
import { PersonalService } from "./personal.service";

@Roles(UserRole.PERSONAL)
@Controller("personal")
export class PersonalController {
  constructor(
    private readonly personal: PersonalService,
    private readonly auth: AuthService,
  ) {}

  @Get("overview")
  overview(@CurrentUser() user: AuthUser) {
    return this.personal.overview(user.sub);
  }

  @Get("balance")
  balance(@CurrentUser() user: AuthUser) {
    return this.personal.balance(user.sub);
  }

  @Get("payments")
  payments(@CurrentUser() user: AuthUser) {
    return this.personal.listPayments(user.sub);
  }

  @Post("payments")
  recordPayment(
    @CurrentUser() user: AuthUser,
    @Body() dto: RecordPersonalPaymentDto,
  ) {
    return this.personal.recordPayment(user.sub, dto);
  }

  @Get("contacts")
  contacts(@CurrentUser() user: AuthUser) {
    return this.personal.contacts(user.sub);
  }

  @Post("contacts")
  createContact(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateContactDto,
  ) {
    return this.personal.createContact(user.sub, dto);
  }

  @Post("wallet")
  attachWallet(
    @CurrentUser() user: AuthUser,
    @Body() dto: AttachWalletDto,
  ) {
    return this.auth.attachWallet(user.sub, dto);
  }
}
