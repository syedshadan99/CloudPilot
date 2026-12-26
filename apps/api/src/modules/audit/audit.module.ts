import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module.js";
import { AuditRepository } from "./audit.repository.js";
import { AuditService } from "./audit.service.js";

@Module({
  imports: [DatabaseModule],
  // Audit writes remain an internal domain capability. The former public
  // controller trusted caller-supplied actor IDs and role strings and exposed
  // records across customers; a customer-safe projection is a separate gap.
  providers: [AuditRepository, AuditService],
  exports: [AuditService, AuditRepository],
})
export class AuditModule {}
