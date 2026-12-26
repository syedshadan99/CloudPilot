import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { VmsService } from "./vms.service.js";

@Controller("vms")
@Roles("customer")
export class VmsController {
  constructor(private readonly vms: VmsService) {}

  @Get()
  listForCustomer(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.vms.listForCustomer(user.userId);
  }

  @Get(":id")
  getVm(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.vms.getVm(id, user.userId);
  }

  @Post(":id/start")
  start(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.vms.start(id, user.userId);
  }

  /** POST /api/v1/vms/:id/stop */
  @Post(":id/stop")
  stop(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.vms.stop(id, user.userId);
  }

  /** POST /api/v1/vms/:id/restart */
  @Post(":id/restart")
  restart(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.vms.restart(id, user.userId);
  }

  /** POST /api/v1/vms/:id/terminate */
  @Post(":id/terminate")
  terminate(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedPrincipal) {
    return this.vms.terminate(id, user.userId);
  }
}
