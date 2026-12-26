import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { PoolClient, QueryResultRow } from "pg";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { DatabaseService } from "../../database/database.service.js";
import { TicketPriority, TicketStatus } from "./dto/support-ticket.dto.js";

export interface SupportTicketRow extends QueryResultRow {
  id: string; customer_id: string; subject: string; description: string; priority: TicketPriority; status: TicketStatus;
  assigned_to: string | null; resolution_notes: string | null; created_at: Date; updated_at: Date;
  related_order_id: string | null; related_vm_id: string | null; related_invoice_id: string | null; provider_organization_id: string | null;
}
export interface SupportTicketMessageRow extends QueryResultRow {
  id: string; ticket_id: string; sender_id: string; sender_role: "CUSTOMER" | "PROVIDER"; visibility: "customer" | "internal"; message: string; created_at: Date;
}
type DbTicketRow = Omit<SupportTicketRow, "priority" | "status"> & { priority: string; status: string };
type TicketFilters = { status?: TicketStatus; priority?: TicketPriority };

const priorityToDb: Record<TicketPriority, string> = { [TicketPriority.LOW]: "low", [TicketPriority.MEDIUM]: "normal", [TicketPriority.HIGH]: "high", [TicketPriority.URGENT]: "urgent" };
const priorityFromDb: Record<string, TicketPriority> = { low: TicketPriority.LOW, normal: TicketPriority.MEDIUM, high: TicketPriority.HIGH, urgent: TicketPriority.URGENT };
const statusToDb: Record<TicketStatus, string> = { [TicketStatus.OPEN]: "open", [TicketStatus.IN_PROGRESS]: "in_progress", [TicketStatus.WAITING_ON_CUSTOMER]: "waiting_customer", [TicketStatus.RESOLVED]: "resolved", [TicketStatus.CLOSED]: "closed" };
const statusFromDb: Record<string, TicketStatus> = { open: TicketStatus.OPEN, in_progress: TicketStatus.IN_PROGRESS, waiting_customer: TicketStatus.WAITING_ON_CUSTOMER, resolved: TicketStatus.RESOLVED, closed: TicketStatus.CLOSED };
const organizationExpression = "COALESCE(ro.organization_id, io.organization_id, vo.organization_id)";
const ticketFrom = `support_tickets t
  LEFT JOIN orders ro ON ro.id = t.related_order_id
  LEFT JOIN invoices ri ON ri.id = t.related_invoice_id
  LEFT JOIN orders io ON io.id = ri.order_id
  LEFT JOIN virtual_machines rv ON rv.id = t.related_vm_id
  LEFT JOIN orders vo ON vo.id = rv.order_id`;
const ticketColumns = `t.id, t.customer_id, t.subject, t.description, t.priority, t.status, t.assigned_to,
  (SELECT sm.body FROM support_messages sm
   WHERE sm.ticket_id = t.id AND sm.visibility = 'internal'
   ORDER BY sm.created_at DESC, sm.id DESC LIMIT 1) AS resolution_notes,
  t.created_at, t.updated_at, t.related_order_id, t.related_vm_id, t.related_invoice_id, ${organizationExpression} AS provider_organization_id`;

@Injectable()
export class SupportRepository {
  constructor(private readonly db: DatabaseService) {}

  async createTicket(customerId: string, input: { subject: string; description: string; priority?: TicketPriority; relatedOrderId?: string }): Promise<SupportTicketRow> {
    const priority = priorityToDb[input.priority ?? "MEDIUM"];
    const result = input.relatedOrderId
      ? await this.db.query<DbTicketRow>(
        `INSERT INTO support_tickets (customer_id, subject, description, priority, status, related_order_id)
         SELECT $1, $2, $3, $4, 'open', o.id FROM orders o WHERE o.id = $5 AND o.customer_id = $1 RETURNING *`,
        [customerId, input.subject, input.description, priority, input.relatedOrderId],
      )
      : await this.db.query<DbTicketRow>(
        `INSERT INTO support_tickets (customer_id, subject, description, priority, status) VALUES ($1,$2,$3,$4,'open') RETURNING *`,
        [customerId, input.subject, input.description, priority],
      );
    if (!result.rows[0]) throw new NotFoundException("Related customer order was not found");
    const row = { ...result.rows[0], provider_organization_id: null } as SupportTicketRow;
    return this.mapTicket(row);
  }

  async listByCustomer(customerId: string, filters: TicketFilters = {}): Promise<SupportTicketRow[]> {
    const values: unknown[] = [customerId];
    let where = "t.customer_id = $1";
    if (filters.status) { values.push(statusToDb[filters.status]); where += ` AND t.status = $${values.length}`; }
    if (filters.priority) { values.push(priorityToDb[filters.priority]); where += ` AND t.priority = $${values.length}`; }
    const result = await this.db.query<DbTicketRow>(`SELECT ${ticketColumns} FROM ${ticketFrom} WHERE ${where} ORDER BY t.created_at DESC, t.id DESC`, values);
    return result.rows.map((row) => this.mapTicket(row));
  }

  async listForProvider(user: AuthenticatedPrincipal, filters: TicketFilters = {}): Promise<SupportTicketRow[]> {
    const values: unknown[] = [user.userId];
    const where = user.role === "provider_admin"
      ? `EXISTS (SELECT 1 FROM organization_members om JOIN organizations o ON o.id = om.organization_id AND o.status = 'active' WHERE om.user_id = $1 AND om.organization_id = ${organizationExpression} AND om.member_role IN ('owner','admin'))`
      : `t.assigned_to = $1 AND EXISTS (SELECT 1 FROM organization_members om JOIN organizations o ON o.id = om.organization_id AND o.status = 'active' WHERE om.user_id = $1 AND om.organization_id = ${organizationExpression})`;
    if (filters.status) values.push(statusToDb[filters.status]);
    const statusFilter = filters.status ? ` AND t.status = $${values.length}` : "";
    if (filters.priority) values.push(priorityToDb[filters.priority]);
    const priorityFilter = filters.priority ? ` AND t.priority = $${values.length}` : "";
    const result = await this.db.query<DbTicketRow>(`SELECT ${ticketColumns} FROM ${ticketFrom} WHERE ${where}${statusFilter}${priorityFilter} ORDER BY t.updated_at DESC, t.id DESC`, values);
    return result.rows.map((row) => this.mapTicket(row));
  }

  async getThread(id: string, user: AuthenticatedPrincipal): Promise<{ ticket: SupportTicketRow; messages: SupportTicketMessageRow[] }> {
    return this.db.transaction(async (client) => {
      const ticket = await this.lockTicket(client, id, "FOR SHARE");
      await this.assertAccess(client, ticket, user);
      const messages = await this.readMessages(client, id, user.role !== "customer");
      return { ticket: this.mapTicket(ticket), messages };
    });
  }

  async addMessage(id: string, user: AuthenticatedPrincipal, message: string): Promise<SupportTicketMessageRow> {
    return this.db.transaction(async (client) => {
      const ticket = await this.lockTicket(client, id, "FOR UPDATE");
      await this.assertAccess(client, ticket, user);
      if (ticket.status === "closed") throw new ConflictException("Closed support tickets do not accept replies");
      const inserted = await client.query<SupportTicketMessageRow>(
        `INSERT INTO support_messages (ticket_id, author_id, visibility, body) VALUES ($1,$2,'customer',$3)
         RETURNING id, ticket_id, author_id AS sender_id, $4::text AS sender_role, visibility, body AS message, created_at`,
        [id, user.userId, message, user.role === "customer" ? "CUSTOMER" : "PROVIDER"],
      );
      if (user.role === "customer" && ticket.status === "waiting_customer") {
        await client.query(`UPDATE support_tickets SET status = 'in_progress', updated_at = NOW() WHERE id = $1`, [id]);
      } else {
        await client.query(`UPDATE support_tickets SET updated_at = NOW() WHERE id = $1`, [id]);
      }
      return inserted.rows[0]!;
    });
  }

  async updateStatus(id: string, user: AuthenticatedPrincipal, status: TicketStatus, resolutionNotes?: string): Promise<SupportTicketRow> {
    return this.db.transaction(async (client) => {
      const ticket = await this.lockTicket(client, id, "FOR UPDATE");
      await this.assertAccess(client, ticket, user);
      const nextStatus = statusToDb[status];
      if (user.role === "customer" && status !== "CLOSED") throw new ForbiddenException("Customers may only close their own tickets");
      if (ticket.status === "closed") {
        if (nextStatus === ticket.status) return this.mapTicket(ticket);
        throw new ConflictException("Closed support tickets cannot be reopened");
      }
      if (ticket.status === nextStatus) return this.mapTicket(ticket);
      const allowed: Record<string, string[]> = {
        open: ["in_progress", "waiting_customer", "resolved", "closed"],
        in_progress: ["waiting_customer", "resolved", "closed"],
        waiting_customer: ["in_progress", "resolved", "closed"],
        resolved: ["closed"],
      };
      if (user.role !== "customer" && !allowed[ticket.status]?.includes(nextStatus)) throw new ConflictException("Support ticket status transition is not allowed");
      const result = await client.query<DbTicketRow>(
        `UPDATE support_tickets SET status = $2,
           closed_at = CASE WHEN $2 = 'closed' THEN COALESCE(closed_at, NOW()) ELSE closed_at END, updated_at = NOW()
         WHERE id = $1 RETURNING *`, [id, nextStatus],
      );
      const notes = user.role === "customer" ? undefined : resolutionNotes?.trim();
      if (notes) {
        await client.query(
          `INSERT INTO support_messages (ticket_id, author_id, visibility, body)
           VALUES ($1, $2, 'internal', $3)`,
          [id, user.userId, notes],
        );
      }
      return this.mapTicket({
        ...result.rows[0]!,
        provider_organization_id: ticket.provider_organization_id,
        resolution_notes: notes || ticket.resolution_notes,
      });
    });
  }

  async assignTicket(id: string, actor: AuthenticatedPrincipal, assignedTo: string): Promise<SupportTicketRow> {
    return this.db.transaction(async (client) => {
      const ticket = await this.lockTicket(client, id, "FOR UPDATE");
      if (actor.role !== "provider_admin" || !ticket.provider_organization_id) throw new ForbiddenException("Ticket assignment requires an organization-linked ticket and provider administrator");
      const actorMembership = await client.query(
        `SELECT 1 FROM organization_members om JOIN organizations o ON o.id = om.organization_id AND o.status = 'active'
         WHERE om.organization_id = $1 AND om.user_id = $2 AND om.member_role IN ('owner','admin')`,
        [ticket.provider_organization_id, actor.userId],
      );
      if (!actorMembership.rowCount) throw new ForbiddenException("Provider administrator membership is required");
      const assignee = await client.query(
        `SELECT 1 FROM organization_members om JOIN users u ON u.id = om.user_id
         WHERE om.organization_id = $1 AND om.user_id = $2 AND u.status = 'active' AND u.role IN ('provider_admin','provider_staff')`,
        [ticket.provider_organization_id, assignedTo],
      );
      if (!assignee.rowCount) throw new BadRequestException("Assignee must be an active provider member of the ticket organization");
      if (ticket.status === "closed") throw new ConflictException("Closed support tickets cannot be assigned");
      const result = await client.query<DbTicketRow>(`UPDATE support_tickets SET assigned_to = $2, updated_at = NOW() WHERE id = $1 RETURNING *`, [id, assignedTo]);
      return this.mapTicket({ ...result.rows[0]!, provider_organization_id: ticket.provider_organization_id });
    });
  }

  private async lockTicket(client: PoolClient, id: string, lock: "FOR SHARE" | "FOR UPDATE"): Promise<DbTicketRow> {
    const result = await client.query<DbTicketRow>(`SELECT ${ticketColumns} FROM ${ticketFrom} WHERE t.id = $1 ${lock} OF t`, [id]);
    if (!result.rows[0]) throw new NotFoundException("Support ticket not found");
    return result.rows[0];
  }

  private async assertAccess(client: PoolClient, ticket: DbTicketRow, user: AuthenticatedPrincipal): Promise<void> {
    if (user.role === "customer") {
      if (ticket.customer_id !== user.userId) throw new NotFoundException("Support ticket not found");
      return;
    }
    if (user.role === "provider_staff") {
      if (ticket.assigned_to !== user.userId || !ticket.provider_organization_id) throw new NotFoundException("Support ticket not found");
      const membership = await client.query(
        `SELECT 1 FROM organization_members om JOIN organizations o ON o.id = om.organization_id AND o.status = 'active'
         WHERE om.organization_id = $1 AND om.user_id = $2`, [ticket.provider_organization_id, user.userId],
      );
      if (membership.rowCount) return;
      throw new NotFoundException("Support ticket not found");
    }
    if (user.role === "provider_admin") {
      const membership = ticket.provider_organization_id ? await client.query(
        `SELECT 1 FROM organization_members om JOIN organizations o ON o.id = om.organization_id AND o.status = 'active'
         WHERE om.organization_id = $1 AND om.user_id = $2 AND om.member_role IN ('owner','admin')`,
        [ticket.provider_organization_id, user.userId],
      ) : { rowCount: 0 };
      if (membership.rowCount) return;
    }
    throw new NotFoundException("Support ticket not found");
  }

  private async readMessages(client: PoolClient, ticketId: string, includeInternal: boolean): Promise<SupportTicketMessageRow[]> {
    const result = await client.query<SupportTicketMessageRow>(
      `SELECT m.id, m.ticket_id, m.author_id AS sender_id,
              CASE WHEN u.role = 'customer' THEN 'CUSTOMER' ELSE 'PROVIDER' END AS sender_role,
              m.visibility, m.body AS message, m.created_at
       FROM support_messages m JOIN users u ON u.id = m.author_id
       WHERE m.ticket_id = $1 AND ($2::boolean OR m.visibility = 'customer')
       ORDER BY m.created_at ASC, m.id ASC`, [ticketId, includeInternal],
    );
    return result.rows;
  }

  private mapTicket(row: DbTicketRow | SupportTicketRow): SupportTicketRow {
    return { ...row, priority: priorityFromDb[row.priority] ?? TicketPriority.MEDIUM, status: statusFromDb[row.status] ?? TicketStatus.OPEN } as SupportTicketRow;
  }
}
