import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ParseUuidPipe } from "../../common/pipes/parse-uuid.pipe.js";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { SupportService } from "./support.service.js";
import { AddTicketMessageDto, AssignTicketDto, CreateTicketDto, SupportTicketQueryDto, UpdateTicketStatusDto } from "./dto/support-ticket.dto.js";

@Controller("support/tickets")
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Post()
  @Roles("customer")
  createTicket(@CurrentUser() user: AuthenticatedPrincipal, @Body() dto: CreateTicketDto) {
    return this.support.createTicket(user, dto);
  }

  @Get()
  @Roles("customer", "provider_admin", "provider_staff")
  listTickets(@CurrentUser() user: AuthenticatedPrincipal, @Query() query: SupportTicketQueryDto) {
    return this.support.listTickets(user, query);
  }

  @Get(":id")
  @Roles("customer", "provider_admin", "provider_staff")
  getTicket(@CurrentUser() user: AuthenticatedPrincipal, @Param("id", ParseUuidPipe) id: string) {
    return this.support.getTicket(user, id);
  }

  @Post(":id/messages")
  @Roles("customer", "provider_admin", "provider_staff")
  addMessage(@CurrentUser() user: AuthenticatedPrincipal, @Param("id", ParseUuidPipe) id: string, @Body() dto: AddTicketMessageDto) {
    return this.support.addMessage(user, id, dto);
  }

  @Patch(":id/status")
  @Roles("customer", "provider_admin", "provider_staff")
  updateStatus(@CurrentUser() user: AuthenticatedPrincipal, @Param("id", ParseUuidPipe) id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.support.updateStatus(user, id, dto);
  }

  @Patch(":id/assign")
  @Roles("provider_admin")
  assignTicket(@CurrentUser() user: AuthenticatedPrincipal, @Param("id", ParseUuidPipe) id: string, @Body() dto: AssignTicketDto) {
    return this.support.assignTicket(user, id, dto);
  }
}
