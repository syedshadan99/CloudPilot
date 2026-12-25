import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { UpgradesService } from "./upgrades.service.js";
import {
  CreateUpgradeRequestDto,
  ConfirmUpgradeRequestDto,
  ApproveUpgradeRequestDto,
  RejectUpgradeRequestDto,
} from "./dto/upgrade-request.dto.js";

@Controller()
export class UpgradesController {
  constructor(private readonly upgrades: UpgradesService) {}

  /**
   * POST /api/v1/vms/:id/upgrade-requests
   * Customer initiates an upgrade/downgrade/resize request.
   */
  @Post("vms/:id/upgrade-requests")
  @Roles("customer")
  requestUpgrade(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) vmId: string,
    @Body() dto: CreateUpgradeRequestDto,
  ) {
    return this.upgrades.requestUpgrade(vmId, { ...dto, customerId: user.userId });
  }

  /**
   * GET /api/v1/vms/:id/upgrade-requests
   * List upgrade requests for a specific VM.
   */
  @Get("vms/:id/upgrade-requests")
  @Roles("customer")
  listForVm(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) vmId: string,
  ) {
    return this.upgrades.listByVm(vmId, user.userId);
  }

  /**
   * GET /api/v1/upgrade-requests/:id
   * Get an upgrade request by ID.
   */
  @Get("upgrade-requests/:id")
  getById(@CurrentUser() user: AuthenticatedPrincipal, @Param("id", ParseUUIDPipe) id: string) {
    return this.upgrades.getById(id, user);
  }

  /**
   * POST /api/v1/upgrade-requests/:id/confirm
   * Customer confirms intention/quote.
   */
  @Post("upgrade-requests/:id/confirm")
  @Roles("customer")
  confirmUpgrade(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() _dto: ConfirmUpgradeRequestDto,
  ) {
    return this.upgrades.confirmUpgrade(id, user.userId);
  }

  /**
   * POST /api/v1/upgrade-requests/:id/approve
   * Provider approves the upgrade request.
   */
  @Post("upgrade-requests/:id/approve")
  @Roles("provider_admin", "provider_staff")
  approveUpgrade(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: ApproveUpgradeRequestDto,
  ) {
    return this.upgrades.approveUpgrade(id, { ...dto, providerId: user.userId });
  }

  /**
   * POST /api/v1/upgrade-requests/:id/reject
   * Provider rejects the upgrade request.
   */
  @Post("upgrade-requests/:id/reject")
  @Roles("provider_admin", "provider_staff")
  rejectUpgrade(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: RejectUpgradeRequestDto,
  ) {
    return this.upgrades.rejectUpgrade(id, { ...dto, providerId: user.userId });
  }
}
