import { Body, Controller, Get, HttpCode, Post } from "@nestjs/common";
import { Public } from "../common/decorators/public.decorator";
import { StellarService } from "../stellar/stellar.service";

@Public()
@Controller("relay")
export class RelayController {
  constructor(private readonly stellar: StellarService) {}

  @Get()
  info() {
    return this.stellar.relayInfo();
  }

  @Post()
  @HttpCode(200)
  relay(@Body() body: { xdr?: string }) {
    return this.stellar.relay(String(body?.xdr || ""));
  }
}
