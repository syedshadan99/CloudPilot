import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { AuditService } from "./audit.service.js";
import { AppendAuditLogDto, QueryAuditLogsDto } from "./dto/audit-log.dto.js";

@Controller("audit")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  /** POST /api/v1/audit/logs — Provider/internal event append */
  @Post("logs")
  @Roles("provider_admin", "provider_staff")
  append(@CurrentUser() user: AuthenticatedPrincipal, @Body() dto: AppendAuditLogDto) {
    return this.audit.append({
      ...dto,
      actorId: user.userId,
      actorRole: user.role === "customer" ? "CUSTOMER" : "PROVIDER",
    });
  }

  /** GET /api/v1/audit/logs */
  @Get("logs")
  queryLogs(@CurrentUser() user: AuthenticatedPrincipal, @Query() query: QueryAuditLogsDto) {
    const isProvider = user.role === "provider_admin" || user.role === "provider_staff";
    return this.audit.queryLogs({
      ...query,
      actorId: isProvider ? (query.actorId === "ALL" ? "ALL" : query.actorId || "ALL") : user.userId,
      role: isProvider ? "PROVIDER" : "CUSTOMER",
    });
  }

  /** GET /api/v1/audit/logs/entity/:entityType/:entityId */
  @Get("logs/entity/:entityType/:entityId")
  getEntityHistory(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("entityType") entityType: string,
    @Param("entityId") entityId: string,
    @Query("limit") limit?: string,
  ) {
    const isProvider = user.role === "provider_admin" || user.role === "provider_staff";
    return this.audit.getEntityHistory(
      entityType,
      entityId,
      user.userId,
      isProvider ? "PROVIDER" : "CUSTOMER",
      limit ? Math.min(100, Math.max(1, parseInt(limit, 10) || 50)) : 50,
    );
  }
}
