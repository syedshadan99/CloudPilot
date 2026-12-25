import { ForbiddenException, Injectable, Logger } from "@nestjs/common";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { SupportRepository } from "./support.repository.js";
import type { AddTicketMessageDto, AssignTicketDto, CreateTicketDto, SupportTicketQueryDto, UpdateTicketStatusDto } from "./dto/support-ticket.dto.js";

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(private readonly repo: SupportRepository) {}

  async createTicket(user: AuthenticatedPrincipal, dto: CreateTicketDto) {
    if (user.role !== "customer") throw new ForbiddenException("Customer role required to create a support ticket");
    const ticket = await this.repo.createTicket(user.userId, dto);
    this.logger.log(`Support ticket ${ticket.id} created for authenticated customer ${user.userId}`);
    return this.publicTicket(ticket, false);
  }

  async listTickets(user: AuthenticatedPrincipal, filters: SupportTicketQueryDto = {}) {
    const rows = user.role === "customer"
      ? await this.repo.listByCustomer(user.userId, filters)
      : await this.repo.listForProvider(user, filters);
    return rows.map((row) => this.publicTicket(row, user.role !== "customer"));
  }

  async getTicket(user: AuthenticatedPrincipal, id: string) {
    const result = await this.repo.getThread(id, user);
    return {
      ticket: this.publicTicket(result.ticket, user.role !== "customer"),
      messages: result.messages.map((item) => ({
        id: item.id, ticketId: item.ticket_id, senderId: item.sender_id, senderRole: item.sender_role,
        visibility: item.visibility, message: item.message, createdAt: item.created_at,
      })),
    };
  }

  async addMessage(user: AuthenticatedPrincipal, id: string, dto: AddTicketMessageDto) {
    const message = await this.repo.addMessage(id, user, dto.message);
    this.logger.log(`Support ticket ${id} received a reply from authenticated ${user.role} ${user.userId}`);
    return { id: message.id, ticketId: message.ticket_id, senderId: message.sender_id, senderRole: message.sender_role, visibility: message.visibility, message: message.message, createdAt: message.created_at };
  }

  async updateStatus(user: AuthenticatedPrincipal, id: string, dto: UpdateTicketStatusDto) {
    const ticket = await this.repo.updateStatus(id, user, dto.status, dto.resolutionNotes);
    this.logger.log(`Support ticket ${id} status changed to ${dto.status} by authenticated ${user.role} ${user.userId}`);
    return this.publicTicket(ticket, user.role !== "customer");
  }

  async assignTicket(user: AuthenticatedPrincipal, id: string, dto: AssignTicketDto) {
    const ticket = await this.repo.assignTicket(id, user, dto.assignedTo);
    this.logger.log(`Support ticket ${id} assigned by authenticated provider administrator ${user.userId}`);
    return this.publicTicket(ticket, true);
  }

  private publicTicket(ticket: { id: string; customer_id: string; subject: string; description: string; priority: string; status: string; assigned_to: string | null; resolution_notes: string | null; created_at: Date; updated_at: Date }, providerView: boolean) {
    return {
      id: ticket.id,
      subject: ticket.subject,
      description: ticket.description,
      priority: ticket.priority,
      status: ticket.status,
      ...(providerView ? { customerId: ticket.customer_id, assignedTo: ticket.assigned_to, resolutionNotes: ticket.resolution_notes } : {}),
      createdAt: ticket.created_at,
      updatedAt: ticket.updated_at,
    };
  }
}
