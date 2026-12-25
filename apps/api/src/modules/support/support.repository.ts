import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service.js";
import { TicketPriority, TicketStatus } from "./dto/support-ticket.dto.js";

export interface SupportTicketRow {
  id: string;
  customer_id: string;
  customer_name?: string | null;
  customer_email?: string | null;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  resolution_notes?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface SupportTicketMessageRow {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_name?: string | null;
  sender_role: string;
  message: string;
  visibility?: string;
  created_at: Date;
}

const PRIORITY_TO_DB: Record<string, string> = {
  LOW: "low",
  MEDIUM: "normal",
  NORMAL: "normal",
  HIGH: "high",
  URGENT: "urgent",
  low: "low",
  normal: "normal",
  high: "high",
  urgent: "urgent",
};

const PRIORITY_FROM_DB: Record<string, TicketPriority> = {
  low: TicketPriority.LOW,
  normal: TicketPriority.MEDIUM,
  high: TicketPriority.HIGH,
  urgent: TicketPriority.URGENT,
};

const STATUS_TO_DB: Record<string, string> = {
  OPEN: "open",
  IN_PROGRESS: "in_progress",
  WAITING_ON_CUSTOMER: "waiting_customer",
  WAITING_CUSTOMER: "waiting_customer",
  RESOLVED: "resolved",
  CLOSED: "closed",
  open: "open",
  in_progress: "in_progress",
  waiting_customer: "waiting_customer",
  resolved: "resolved",
  closed: "closed",
};

const STATUS_FROM_DB: Record<string, TicketStatus> = {
  open: TicketStatus.OPEN,
  in_progress: TicketStatus.IN_PROGRESS,
  waiting_customer: TicketStatus.WAITING_ON_CUSTOMER,
  resolved: TicketStatus.RESOLVED,
  closed: TicketStatus.CLOSED,
};

function mapTicketRow(row: Record<string, unknown>): SupportTicketRow {
  const rawPriority = String(row.priority ?? "normal");
  const rawStatus = String(row.status ?? "open");
  return {
    id: String(row.id),
    customer_id: String(row.customer_id),
    customer_name: typeof row.customer_name === "string" ? row.customer_name : null,
    customer_email: typeof row.customer_email === "string" ? row.customer_email : null,
    subject: String(row.subject),
    description: String(row.description),
    priority: PRIORITY_FROM_DB[rawPriority] ?? (rawPriority as TicketPriority),
    status: STATUS_FROM_DB[rawStatus] ?? (rawStatus as TicketStatus),
    assigned_to: typeof row.assigned_to === "string" ? row.assigned_to : null,
    assigned_to_name: typeof row.assigned_to_name === "string" ? row.assigned_to_name : null,
    resolution_notes: null,
    created_at: row.created_at as Date,
    updated_at: row.updated_at as Date,
  };
}

function mapMessageRow(row: Record<string, unknown>): SupportTicketMessageRow {
  return {
    id: String(row.id),
    ticket_id: String(row.ticket_id),
    sender_id: String(row.author_id ?? row.sender_id),
    sender_name: typeof row.sender_name === "string" ? row.sender_name : null,
    sender_role: String(row.sender_role ?? "CUSTOMER"),
    message: String(row.body ?? row.message ?? ""),
    visibility: typeof row.visibility === "string" ? row.visibility : "customer",
    created_at: row.created_at as Date,
  };
}

@Injectable()
export class SupportRepository {
  constructor(private readonly db: DatabaseService) {}

  async createTicket(params: {
    customerId: string;
    subject: string;
    description: string;
    priority?: TicketPriority;
  }): Promise<SupportTicketRow> {
    const dbPriority = PRIORITY_TO_DB[params.priority ?? "MEDIUM"] ?? "normal";
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO support_tickets
         (customer_id, subject, description, priority, status)
       VALUES ($1, $2, $3, $4, 'open')
       RETURNING *`,
      [
        params.customerId,
        params.subject,
        params.description,
        dbPriority,
      ],
    );
    return mapTicketRow(r.rows[0]!);
  }

  async findById(id: string): Promise<SupportTicketRow | undefined> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT st.*, cu.full_name AS customer_name, cu.email AS customer_email,
              au.full_name AS assigned_to_name
       FROM support_tickets st
       JOIN users cu ON cu.id = st.customer_id
       LEFT JOIN users au ON au.id = st.assigned_to
       WHERE st.id = $1`,
      [id],
    );
    return r.rows[0] ? mapTicketRow(r.rows[0]) : undefined;
  }

  async isTicketInOrganization(ticketId: string, organizationId: string): Promise<boolean> {
    const r = await this.db.query<{ matched: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM support_tickets st
         WHERE st.id = $1
           AND (
             EXISTS (SELECT 1 FROM offers o WHERE o.organization_id = $2 AND o.customer_id = st.customer_id)
             OR EXISTS (SELECT 1 FROM orders ord WHERE ord.organization_id = $2 AND ord.customer_id = st.customer_id)
             OR EXISTS (SELECT 1 FROM orders ord WHERE ord.organization_id = $2 AND ord.id = st.related_order_id)
             OR EXISTS (
               SELECT 1 FROM virtual_machines vm JOIN orders ord ON ord.id = vm.order_id
               WHERE ord.organization_id = $2 AND vm.id = st.related_vm_id
             )
           )
       ) AS matched`,
      [ticketId, organizationId],
    );
    return r.rows[0]?.matched === true;
  }

  async listByCustomer(customerId: string): Promise<SupportTicketRow[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT st.*, cu.full_name AS customer_name, cu.email AS customer_email,
              au.full_name AS assigned_to_name
       FROM support_tickets st
       JOIN users cu ON cu.id = st.customer_id
       LEFT JOIN users au ON au.id = st.assigned_to
       WHERE st.customer_id = $1
       ORDER BY st.created_at DESC`,
      [customerId],
    );
    return r.rows.map(mapTicketRow);
  }

  async listByOrganization(
    organizationId: string,
    filters?: {
      status?: string;
      assignedTo?: string;
      priority?: string;
    },
  ): Promise<SupportTicketRow[]> {
    const params: unknown[] = [organizationId];
    let sql = `SELECT st.*, cu.full_name AS customer_name, cu.email AS customer_email,
                      au.full_name AS assigned_to_name
               FROM support_tickets st
               JOIN users cu ON cu.id = st.customer_id
               LEFT JOIN users au ON au.id = st.assigned_to
               WHERE (
                 EXISTS (SELECT 1 FROM offers o WHERE o.organization_id = $1 AND o.customer_id = st.customer_id)
                 OR EXISTS (SELECT 1 FROM orders ord WHERE ord.organization_id = $1 AND ord.customer_id = st.customer_id)
                 OR EXISTS (SELECT 1 FROM orders ord WHERE ord.organization_id = $1 AND ord.id = st.related_order_id)
                 OR EXISTS (
                   SELECT 1 FROM virtual_machines vm JOIN orders ord ON ord.id = vm.order_id
                   WHERE ord.organization_id = $1 AND vm.id = st.related_vm_id
                 )
               )`;

    if (filters?.status) {
      params.push(STATUS_TO_DB[filters.status] ?? filters.status.toLowerCase());
      sql += ` AND st.status = $${params.length}`;
    }
    if (filters?.assignedTo) {
      params.push(filters.assignedTo);
      sql += ` AND st.assigned_to = $${params.length}`;
    }
    if (filters?.priority) {
      params.push(PRIORITY_TO_DB[filters.priority] ?? filters.priority.toLowerCase());
      sql += ` AND st.priority = $${params.length}`;
    }

    sql += ` ORDER BY st.created_at DESC`;
    const r = await this.db.query<Record<string, unknown>>(sql, params);
    return r.rows.map(mapTicketRow);
  }

  async listAll(filters?: {
    status?: string;
    assignedTo?: string;
    priority?: string;
  }): Promise<SupportTicketRow[]> {
    let sql = `SELECT st.*, cu.full_name AS customer_name, cu.email AS customer_email,
                      au.full_name AS assigned_to_name
               FROM support_tickets st
               JOIN users cu ON cu.id = st.customer_id
               LEFT JOIN users au ON au.id = st.assigned_to
               WHERE 1=1`;
    const params: unknown[] = [];

    if (filters?.status) {
      params.push(STATUS_TO_DB[filters.status] ?? filters.status.toLowerCase());
      sql += ` AND st.status = $${params.length}`;
    }
    if (filters?.assignedTo) {
      params.push(filters.assignedTo);
      sql += ` AND st.assigned_to = $${params.length}`;
    }
    if (filters?.priority) {
      params.push(PRIORITY_TO_DB[filters.priority] ?? filters.priority.toLowerCase());
      sql += ` AND st.priority = $${params.length}`;
    }

    sql += ` ORDER BY st.created_at DESC`;
    const r = await this.db.query<Record<string, unknown>>(sql, params);
    return r.rows.map(mapTicketRow);
  }

  async updateStatus(
    id: string,
    status: TicketStatus,
    _resolutionNotes?: string,
  ): Promise<SupportTicketRow | undefined> {
    const dbStatus = STATUS_TO_DB[status] ?? String(status).toLowerCase();
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE support_tickets
       SET status = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, dbStatus],
    );
    return r.rows[0] ? mapTicketRow(r.rows[0]) : undefined;
  }

  async assignTicket(
    id: string,
    assignedTo: string,
  ): Promise<SupportTicketRow | undefined> {
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE support_tickets
       SET assigned_to = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, assignedTo],
    );
    return r.rows[0] ? mapTicketRow(r.rows[0]) : undefined;
  }

  async addMessage(params: {
    ticketId: string;
    senderId: string;
    senderRole: string;
    message: string;
  }): Promise<SupportTicketMessageRow> {
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO support_messages
         (ticket_id, author_id, visibility, body)
       VALUES ($1, $2, 'customer', $3)
       RETURNING *`,
      [
        params.ticketId,
        params.senderId,
        params.message,
      ],
    );
    return mapMessageRow({ ...r.rows[0]!, sender_role: params.senderRole });
  }

  async listMessages(ticketId: string): Promise<SupportTicketMessageRow[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT sm.*, u.full_name AS sender_name,
              CASE WHEN u.role IN ('provider_admin', 'provider_staff') THEN 'PROVIDER' ELSE 'CUSTOMER' END AS sender_role
       FROM support_messages sm
       JOIN users u ON u.id = sm.author_id
       WHERE sm.ticket_id = $1
       ORDER BY sm.created_at ASC`,
      [ticketId],
    );
    return r.rows.map(mapMessageRow);
  }
}
