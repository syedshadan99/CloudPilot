import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { UsageService } from "./usage.service.js";
import { VmsService } from "../vms/vms.service.js";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";

@Controller("vms")
@Roles("customer")
export class UsageController {
  constructor(
    private readonly usage: UsageService,
    private readonly vms: VmsService,
  ) {}

  @Get(":id/usage")
  getUsage(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedPrincipal,
    @Query("limit") limit?: string,
  ) {
    return this.usage.getUsage(id, user.userId, limit ? Number(limit) : 48);
  }

  @Get(":id/events")
  getEvents(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.vms.getVm(id, user.userId).then((r) => r.events);
  }
}
