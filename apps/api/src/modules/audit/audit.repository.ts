import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service.js";

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  organization_id?: string | null;
  actor_role?: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  reason?: string | null;
  request_id?: string | null;
  ip_address: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: Date;
}

const AUDIT_COLUMNS = `id, actor_id, organization_id, action, entity_type, entity_id, old_data, new_data, reason, request_id, ip_address, created_at`;

/**
 * Immutable Audit Repository.
 *
 * Immutability Contract:
 *  - Only INSERT and SELECT operations are permitted.
 *  - Under NO circumstances are UPDATE or DELETE queries exposed.
 *  - Underlying database rules also block direct SQL mutations.
 */
@Injectable()
export class AuditRepository {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Append a single immutable audit entry.
   */
  async append(params: {
    actorId: string;
    actorRole?: string;
    organizationId?: string;
    action: string;
    entityType: string;
    entityId: string;
    oldData?: Record<string, unknown>;
    newData?: Record<string, unknown>;
    reason?: string;
    ipAddress?: string;
    metadata?: Record<string, unknown>;
  }): Promise<AuditLogRow> {
    const reason = params.reason ?? (typeof params.metadata?.reason === "string" ? params.metadata.reason : null);
    const r = await this.db.query<AuditLogRow>(
      `INSERT INTO audit_logs
         (actor_id, organization_id, action, entity_type, entity_id, old_data, new_data, reason, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING ${AUDIT_COLUMNS}`,
      [
        params.actorId,
        params.organizationId ?? null,
        params.action,
        params.entityType,
        params.entityId,
        params.oldData ? JSON.stringify(params.oldData) : null,
        params.newData ? JSON.stringify(params.newData) : null,
        reason,
        params.ipAddress ?? null,
      ],
    );
    return r.rows[0]!;
  }

  async findById(id: string): Promise<AuditLogRow | undefined> {
    const r = await this.db.query<AuditLogRow>(
      `SELECT ${AUDIT_COLUMNS} FROM audit_logs WHERE id = $1`,
      [id],
    );
    return r.rows[0];
  }

  async listByActor(actorId: string, limit = 50): Promise<AuditLogRow[]> {
    const r = await this.db.query<AuditLogRow>(
      `SELECT ${AUDIT_COLUMNS} FROM audit_logs
       WHERE actor_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [actorId, limit],
    );
    return r.rows;
  }

  async listByEntity(
    entityType: string,
    entityId: string,
    limit = 50,
  ): Promise<AuditLogRow[]> {
    const r = await this.db.query<AuditLogRow>(
      `SELECT ${AUDIT_COLUMNS} FROM audit_logs
       WHERE entity_type = $1 AND entity_id = $2
       ORDER BY created_at DESC
       LIMIT $3`,
      [entityType, entityId, limit],
    );
    return r.rows;
  }

  async listAll(
    filters?: {
      actorId?: string;
      entityType?: string;
      action?: string;
    },
    limit = 50,
  ): Promise<AuditLogRow[]> {
    let sql = `SELECT ${AUDIT_COLUMNS} FROM audit_logs WHERE 1=1`;
    const params: unknown[] = [];

    if (filters?.actorId) {
      params.push(filters.actorId);
      sql += ` AND actor_id = $${params.length}`;
    }
    if (filters?.entityType) {
      params.push(filters.entityType);
      sql += ` AND entity_type = $${params.length}`;
    }
    if (filters?.action) {
      params.push(filters.action);
      sql += ` AND action = $${params.length}`;
    }

    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const r = await this.db.query<AuditLogRow>(sql, params);
    return r.rows;
  }
}
