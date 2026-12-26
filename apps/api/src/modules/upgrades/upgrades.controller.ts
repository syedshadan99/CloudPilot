import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { ParseUuidPipe } from "../../common/pipes/parse-uuid.pipe.js";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { UpgradesService } from "./upgrades.service.js";
import { CreateUpgradeRequestDto, RejectUpgradeRequestDto } from "./dto/upgrade-request.dto.js";

@Controller()
export class UpgradesController {
  constructor(private readonly upgrades: UpgradesService) {}

  @Post("vms/:id/upgrade-requests")
  @Roles("customer")
  requestUpgrade(@Param("id", ParseUuidPipe) vmId: string, @Body() dto: CreateUpgradeRequestDto, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.upgrades.requestUpgrade(vmId, dto, user.userId);
  }

  @Get("vms/:id/upgrade-requests")
  @Roles("customer")
  listForVm(@Param("id", ParseUuidPipe) vmId: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.upgrades.listByVm(vmId, user.userId);
  }

  @Get("upgrade-requests/:id")
  @Roles("customer")
  getById(@Param("id", ParseUuidPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.upgrades.getById(id, user.userId);
  }

  @Post("upgrade-requests/:id/confirm")
  @Roles("customer")
  confirmUpgrade(@Param("id", ParseUuidPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.upgrades.confirmUpgrade(id, user.userId);
  }

  @Post("upgrade-requests/:id/approve")
  @Roles("provider_admin")
  approveUpgrade(@Param("id", ParseUuidPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.upgrades.approveUpgrade(id, user);
  }

  @Post("upgrade-requests/:id/reject")
  @Roles("provider_admin")
  rejectUpgrade(@Param("id", ParseUuidPipe) id: string, @Body() dto: RejectUpgradeRequestDto, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.upgrades.rejectUpgrade(id, dto, user);
  }
}
