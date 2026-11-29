import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { AuthUser } from "../common/types/auth-user";
import { AdminService } from "./admin.service";
import { CreateMerchantDto } from "./dto/create-merchant.dto";
import { CreateStaffDto } from "./dto/create-staff.dto";
import { UpdateMerchantDto } from "./dto/update-merchant.dto";

@Roles(UserRole.ADMIN)
@Controller("admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("overview")
  overview() {
    return this.admin.overview();
  }

  @Get("merchants")
  merchants() {
    return this.admin.listMerchants();
  }

  @Post("merchants")
  createMerchant(
    @Body() dto: CreateMerchantDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.admin.createMerchant(dto, user.sub);
  }

  @Get("merchants/:id")
  merchant(@Param("id") id: string) {
    return this.admin.getMerchant(id);
  }

  @Patch("merchants/:id")
  updateMerchant(
    @Param("id") id: string,
    @Body() dto: UpdateMerchantDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.admin.updateMerchant(id, dto, user.sub);
  }

  @Post("merchants/:id/staff")
  createStaff(
    @Param("id") id: string,
    @Body() dto: CreateStaffDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.admin.createStaff(id, dto, user.sub);
  }

  @Post("merchants/:id/trustline")
  retryTrustline(@Param("id") id: string) {
    return this.admin.retryTrustline(id);
  }

  @Get("audit")
  audit() {
    return this.admin.listAudit();
  }
}
