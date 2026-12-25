import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { AuthorizationService } from "../identity/services/authorization.service.js";
import { UUID_SHAPE } from "../provider/dto/provider.dto.js";
import { SupportService } from "./support.service.js";
import {
  CreateTicketDto,
  AddTicketMessageDto,
  UpdateTicketStatusDto,
  AssignTicketDto,
} from "./dto/support-ticket.dto.js";

@Controller("support/tickets")
export class SupportController {
  constructor(
    private readonly support: SupportService,
    private readonly authorization: AuthorizationService,
  ) {}

  /** POST /api/v1/support/tickets */
  @Post()
  @Roles("customer")
  createTicket(@CurrentUser() user: AuthenticatedPrincipal, @Body() dto: CreateTicketDto) {
    return this.support.createTicket({ ...dto, customerId: user.userId });
  }

  /** GET /api/v1/support/tickets */
  @Get()
  async listTickets(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Query("organizationId") organizationId?: string,
    @Query("status") status?: string,
    @Query("assignedTo") assignedTo?: string,
    @Query("priority") priority?: string,
  ) {
    const isProvider = user.role === "provider_admin" || user.role === "provider_staff";
    if (isProvider) {
      const orgId = this.requireOrganizationId(organizationId);
      await this.authorization.assertOrganizationMember(user.userId, orgId);
      return this.support.listTickets(user.userId, "PROVIDER", {
        organizationId: orgId,
        status,
        assignedTo,
        priority,
      });
    }
    return this.support.listTickets(user.userId, "CUSTOMER", { status, priority });
  }

  /** GET /api/v1/support/tickets/:id */
  @Get(":id")
  async getTicket(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Query("organizationId") organizationId?: string,
  ) {
    const isProvider = user.role === "provider_admin" || user.role === "provider_staff";
    if (isProvider) {
      const orgId = this.requireOrganizationId(organizationId);
      await this.authorization.assertOrganizationMember(user.userId, orgId);
      return this.support.getTicket(id, user.userId, "PROVIDER", orgId);
    }
    return this.support.getTicket(id, user.userId, "CUSTOMER");
  }

  /** POST /api/v1/support/tickets/:id/messages */
  @Post(":id/messages")
  async addMessage(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: AddTicketMessageDto,
    @Query("organizationId") organizationId?: string,
  ) {
    const isProvider = user.role === "provider_admin" || user.role === "provider_staff";
    if (isProvider) {
      const orgId = this.requireOrganizationId(organizationId);
      await this.authorization.assertOrganizationMember(user.userId, orgId);
      return this.support.addMessage(id, {
        ...dto,
        senderId: user.userId,
        senderRole: "PROVIDER",
      }, orgId);
    }
    return this.support.addMessage(id, {
      ...dto,
      senderId: user.userId,
      senderRole: "CUSTOMER",
    });
  }

  /** PATCH /api/v1/support/tickets/:id/status */
  @Patch(":id/status")
  async updateStatus(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateTicketStatusDto,
    @Query("organizationId") organizationId?: string,
  ) {
    const isProvider = user.role === "provider_admin" || user.role === "provider_staff";
    if (isProvider) {
      const orgId = this.requireOrganizationId(organizationId);
      await this.authorization.assertOrganizationMember(user.userId, orgId);
      return this.support.updateStatus(id, {
        ...dto,
        actorId: user.userId,
        actorRole: "PROVIDER",
      }, orgId);
    }
    return this.support.updateStatus(id, {
      ...dto,
      actorId: user.userId,
      actorRole: "CUSTOMER",
    });
  }

  /** PATCH /api/v1/support/tickets/:id/assign */
  @Patch(":id/assign")
  @Roles("provider_admin", "provider_staff")
  async assignTicket(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: AssignTicketDto,
    @Query("organizationId") organizationId?: string,
  ) {
    const orgId = this.requireOrganizationId(organizationId);
    await this.authorization.assertOrganizationMember(user.userId, orgId);
    return this.support.assignTicket(id, { ...dto, providerId: user.userId }, orgId);
  }

  private requireOrganizationId(value: string | undefined): string {
    if (!value || !UUID_SHAPE.test(value)) {
      throw new BadRequestException("A valid organizationId query parameter is required for provider support actions");
    }
    return value;
  }
}
