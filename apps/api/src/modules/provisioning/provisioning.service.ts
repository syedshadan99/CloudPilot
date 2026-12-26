import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { DatabaseService } from "../../database/database.service.js";
import { AuthorizationService } from "../identity/services/authorization.service.js";
import { VmsRepository } from "../vms/vms.repository.js";
import { ProvisioningRepository } from "./provisioning.repository.js";
import { VM_PROVIDER, type VirtualMachineProvider } from "./adapters/index.js";
import type { CreateProvisioningJobDto } from "./dto/index.js";
import type { JobRow } from "./provisioning.repository.js";

@Injectable()
export class ProvisioningService {
  private readonly logger = new Logger(ProvisioningService.name);

  constructor(
    private readonly repo: ProvisioningRepository,
    @Inject(VM_PROVIDER) private readonly vmProvider: VirtualMachineProvider,
    private readonly db: DatabaseService,
    private readonly authorization: AuthorizationService,
    private readonly vms: VmsRepository,
  ) {}

  // ── Job creation ─────────────────────────────────────────────────────────

  /**
   * Create (or return) a provisioning job for an order.
   *
   * Rules enforced:
   *  1. Payment must be verified before provisioning can start.
   *  2. Simulated capacity must be available.
   *  3. UNIQUE(order_id) on the DB table makes this idempotent —
   *     repeated calls return the existing job without creating duplicates.
   */
  async createJob(user: AuthenticatedPrincipal, dto: CreateProvisioningJobDto) {
    const orderResult = await this.db.query<{ id: string; customer_id: string; organization_id: string; vm_configuration: Record<string, unknown>; status: string }>(
      `SELECT id, customer_id, organization_id, vm_configuration, status FROM orders WHERE id = $1`,
      [dto.orderId],
    );
    const order = orderResult.rows[0];
    if (!order) throw new NotFoundException("Order not found");
    await this.authorization.assertOrganizationMember(user.userId, order.organization_id);

    // ── 1. Payment gate ───────────────────────────────────────────────────
    const paymentVerified = await this.isPaymentVerified(dto.orderId);
    if (!paymentVerified) {
      throw new BadRequestException(
        "Payment for this order has not been verified. " +
        "Provisioning cannot start until payment is confirmed.",
      );
    }

    // ── 2. Capacity check ─────────────────────────────────────────────────
    const vmConfig = this.toProviderConfig(order.vm_configuration);
    const capacity = await this.vmProvider.checkCapacity(vmConfig);
    if (!capacity.available) {
      throw new BadRequestException(
        `Insufficient capacity: ${capacity.reason ?? "no capacity available"}`,
      );
    }

    // ── 3. Create (idempotent) ────────────────────────────────────────────
    const job = await this.repo.createJob(order.id, order.customer_id, vmConfig);
    await this.db.query(`UPDATE orders SET status = CASE WHEN status = 'payment_verified' THEN 'provisioning' ELSE status END, updated_at = NOW() WHERE id = $1`, [order.id]);

    this.logger.log(
      `Provisioning job ${job.id} created for order ${dto.orderId} (status: ${job.status})`,
    );
    return job;
  }

  // ── Status / progress ────────────────────────────────────────────────────

  async getJobByOrder(user: AuthenticatedPrincipal, orderId: string) {
    await this.assertProviderOrderAccess(user, orderId);
    const job = await this.repo.findByOrderId(orderId);
    if (!job) throw new NotFoundException(`No provisioning job found for order ${orderId}`);
    const attempts = await this.repo.listAttempts(job.id);
    return { job, attempts };
  }

  /** Customer-safe projection of persisted provisioning state for an owned order. */
  async getCustomerProgress(userId: string, orderId: string) {
    const order = await this.db.query<{ id: string }>(
      `SELECT id FROM orders WHERE id = $1 AND customer_id = $2`,
      [orderId, userId],
    );
    if (!order.rows[0]) throw new NotFoundException("Order not found");

    const job = await this.db.query<{
      id: string; status: string; attempt_count: number; max_attempts: number;
      created_at: Date; updated_at: Date; started_at: Date | null; completed_at: Date | null;
    }>(
      `SELECT id, status, attempt_count, max_attempts, created_at, updated_at, started_at, completed_at
       FROM provisioning_jobs WHERE order_id = $1`,
      [orderId],
    );
    const current = job.rows[0];
    if (!current) return { orderId, provisioning: null, attempts: [] };

    const attempts = await this.db.query<{
      attempt_number: number; stage_reached: string | null; started_at: Date;
      completed_at: Date | null; error: string | null;
    }>(
      `SELECT attempt_number, stage_reached, started_at, completed_at, error
       FROM job_attempts WHERE job_id = $1 ORDER BY attempt_number ASC, started_at ASC`,
      [current.id],
    );
    return {
      orderId,
      provisioning: {
        status: current.status,
        createdAt: current.created_at,
        updatedAt: current.updated_at,
        startedAt: current.started_at,
        completedAt: current.completed_at,
        retryAvailable: false,
      },
      attempts: attempts.rows.map((attempt) => ({
        attemptNumber: attempt.attempt_number,
        stageReached: attempt.stage_reached,
        startedAt: attempt.started_at,
        completedAt: attempt.completed_at,
        errorCode: attempt.error ? "PROVISIONING_ATTEMPT_FAILED" : null,
      })),
    };
  }

  /** Consume payment-verified outbox events into one durable provisioning job. */
  async processEligibleEvents(limit = 5): Promise<void> {
    const claimed = await this.db.transaction(async (client) => {
      const rows = await client.query<{ id: string; aggregate_id: string }>(
        `SELECT id, aggregate_id FROM outbox_events
         WHERE event_type = 'provisioning.eligible'
           AND ((status IN ('pending', 'failed') AND available_at <= NOW())
             OR (status = 'processing' AND locked_at < NOW() - INTERVAL '5 minutes'))
         ORDER BY created_at ASC, id ASC
         LIMIT $1 FOR UPDATE SKIP LOCKED`,
        [limit],
      );
      for (const event of rows.rows) {
        await client.query(
          `UPDATE outbox_events SET status = 'processing', locked_at = NOW(), attempts = attempts + 1
           WHERE id = $1`,
          [event.id],
        );
      }
      return rows.rows;
    });

    for (const event of claimed) {
      try {
        await this.materializeEligibleEvent(event.id, event.aggregate_id);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.error(`Provisioning eligibility event ${event.id} failed: ${message}`);
        await this.db.query(
          `UPDATE outbox_events SET status = 'failed', locked_at = NULL,
             available_at = NOW() + INTERVAL '30 seconds', last_error = $2
           WHERE id = $1 AND status = 'processing'`,
          [event.id, message.slice(0, 1000)],
        );
      }
    }
  }

  private async materializeEligibleEvent(eventId: string, orderId: string): Promise<void> {
    const orderResult = await this.db.query<{ vm_configuration: Record<string, unknown> }>(
      `SELECT vm_configuration FROM orders WHERE id = $1`, [orderId],
    );
    if (!orderResult.rows[0]) throw new ConflictException("Eligible order no longer exists");
    const vmConfig = this.toProviderConfig(orderResult.rows[0].vm_configuration);
    const capacity = await this.vmProvider.checkCapacity(vmConfig);
    if (!capacity.available) throw new ConflictException("Provisioning capacity is temporarily unavailable");

    await this.db.transaction(async (client) => {
      const event = await client.query<{ status: string }>(
        `SELECT status FROM outbox_events WHERE id = $1 FOR UPDATE`, [eventId],
      );
      if (event.rows[0]?.status !== "processing") return;

      const eligible = await client.query<{
        id: string; customer_id: string; organization_id: string; vm_configuration: Record<string, unknown>;
      }>(
        `SELECT o.id, o.customer_id, o.organization_id, o.vm_configuration
         FROM orders o
         JOIN invoices i ON i.order_id = o.id AND i.invoice_type = 'initial_order'
         JOIN payment_records p ON p.invoice_id = i.id AND p.order_id = o.id AND p.status = 'verified'
         JOIN capacity_reservations r ON r.order_id = o.id AND r.status = 'committed'
         WHERE o.id = $1 AND o.status IN ('payment_verified','provisioning','provisioning_failed','active','suspended','completed')
           AND o.payment_verified_at IS NOT NULL AND o.provisioning_eligible_at IS NOT NULL
           AND i.status = 'paid' AND i.amount_paid = i.total AND p.amount = i.total AND p.currency = i.currency
         FOR UPDATE OF o`,
        [orderId],
      );
      const order = eligible.rows[0];
      if (!order) throw new ConflictException("Authoritative payment and capacity eligibility check failed");

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO provisioning_jobs (order_id, customer_id, vm_config)
         VALUES ($1, $2, $3::jsonb) ON CONFLICT (order_id) DO NOTHING RETURNING id`,
        [order.id, order.customer_id, JSON.stringify(vmConfig)],
      );
      const job = inserted.rows[0] ?? (await client.query<{ id: string }>(
        `SELECT id FROM provisioning_jobs WHERE order_id = $1`, [order.id],
      )).rows[0];
      if (!job) throw new Error("Provisioning job was not persisted");

      await client.query(
        `UPDATE orders SET status = CASE WHEN status = 'payment_verified' THEN 'provisioning' ELSE status END,
           updated_at = NOW() WHERE id = $1`, [order.id],
      );
      if (inserted.rows[0]) {
        await client.query(
          `INSERT INTO notifications (user_id, notification_type, title, message, related_entity_type, related_entity_id)
           VALUES ($1, 'provisioning', 'Provisioning queued', 'Your verified order has entered the provisioning queue.', 'order', $2)`,
          [order.customer_id, order.id],
        );
      }
      await client.query(
        `UPDATE outbox_events SET status = 'published', published_at = NOW(), locked_at = NULL, last_error = NULL
         WHERE id = $1`, [eventId],
      );
    });
  }

  async getJobById(user: AuthenticatedPrincipal, jobId: string) {
    const job = await this.repo.findById(jobId);
    if (!job) throw new NotFoundException(`Provisioning job ${jobId} not found`);
    await this.assertProviderOrderAccess(user, job.order_id);
    const attempts = await this.repo.listAttempts(jobId);
    return { job, attempts };
  }

  // ── Worker: process one job ───────────────────────────────────────────────

  /**
   * Called by the worker on each polling tick.
   * Picks up QUEUED jobs and runs the full provisioning sequence.
   * Safe to call concurrently — the DB UNIQUE constraint + status check
   * prevents duplicate processing.
   */
  async processNextBatch(): Promise<void> {
    const jobs = await this.repo.claimPickable(5);
    await Promise.all(jobs.map((job) => this.runJob(job)));
  }

  private async runJob(job: JobRow): Promise<void> {
    const jobId = job.id;
    const attemptNumber = job.attempt_count;
    this.logger.log(`Running job ${jobId} (attempt ${attemptNumber}/${job.max_attempts})`);

    if (!(await this.isPaymentVerified(job.order_id))) {
      await this.repo.updateStatus(jobId, "CANCELLED", { last_error: "Authoritative payment gate failed before provider allocation", completed_at: new Date() });
      this.logger.warn(`Job ${jobId} cancelled because the order is no longer payment-verified`);
      return;
    }

    try {
      const result = await this.vmProvider.provision({
        jobId,
        orderId: job.order_id,
        customerId: job.customer_id,
        config: job.vm_config,
      });

      await this.db.transaction(async (client) => {
        const locked = await client.query<{ status: string }>(`SELECT status FROM provisioning_jobs WHERE id = $1 FOR UPDATE`, [jobId]);
        if (locked.rows[0]?.status !== "ALLOCATING") return;
        await this.repo.updateStatusInTransaction(client, jobId, "READY", {
          simulated_vm_id: result.simulatedVmId,
          simulated_host: result.hostname,
          simulated_ip: result.ipAddress,
          completed_at: new Date(),
          last_error: null,
        });
        const vm = await this.vms.createInTransaction(client, {
          customerId: job.customer_id, provisioningJobId: jobId,
          simulatedVmId: result.simulatedVmId, hostname: result.hostname,
          ipAddress: result.ipAddress, vmConfig: job.vm_config as unknown as Record<string, unknown>,
        });
        await this.vms.recordSystemEventInTransaction(client, {
          vmId: vm.id, fromState: "PROVISIONING", toState: "RUNNING", action: "PROVISION",
          note: "Simulated provisioning completed",
        });
        await client.query(`UPDATE orders SET status = 'active', updated_at = NOW() WHERE id = $1 AND status IN ('provisioning','provisioning_failed')`, [job.order_id]);
        await this.repo.recordAttemptInTransaction(client, jobId, attemptNumber, "READY");
        await client.query(
          `INSERT INTO notifications (user_id, notification_type, title, message, related_entity_type, related_entity_id)
           VALUES ($1, 'provisioning', 'Virtual machine ready', 'Provisioning completed and your virtual machine is ready.', 'order', $2)`,
          [job.customer_id, job.order_id],
        );
      });
      this.logger.log(`Job ${jobId} completed → ${result.simulatedVmId}`);
    } catch (err) {
      const error = (err as Error).message ?? String(err);
      this.logger.warn(`Job ${jobId} failed on attempt ${attemptNumber}: ${error}`);

      const exhausted = attemptNumber >= job.max_attempts;
      await this.db.transaction(async (client) => {
        const locked = await client.query<{ status: string }>(`SELECT status FROM provisioning_jobs WHERE id = $1 FOR UPDATE`, [jobId]);
        if (locked.rows[0]?.status !== "ALLOCATING") return;
        await this.repo.recordAttemptInTransaction(client, jobId, attemptNumber, "FAILED", error);
        await this.repo.updateStatusInTransaction(client, jobId, exhausted ? "FAILED" : "QUEUED", {
          last_error: error, ...(exhausted ? { completed_at: new Date() } : {}),
        });
        if (exhausted) await client.query(`UPDATE orders SET status = 'provisioning_failed', updated_at = NOW() WHERE id = $1 AND status = 'provisioning'`, [job.order_id]);
        if (exhausted) await client.query(
          `INSERT INTO notifications (user_id, notification_type, title, message, related_entity_type, related_entity_id)
           VALUES ($1, 'provisioning', 'Provisioning needs attention', 'CloudPilot could not complete provisioning after its allowed attempts. Support can help with the next step.', 'order', $2)`,
          [job.customer_id, job.order_id],
        );
      });
      if (exhausted) this.logger.error(`Job ${jobId} permanently failed after ${attemptNumber} attempts`);
    }
  }

  // ── Payment gate stub ─────────────────────────────────────────────────────

  /**
   * Verifies that payment for the order is confirmed before provisioning.
   *
   * This check is database-backed and repeated immediately before provider allocation:
   *   SELECT EXISTS(
   *     SELECT 1 FROM payment_records
   *     WHERE order_id = $orderId AND status = 'VERIFIED'
   *   )
   *
   */
  private async isPaymentVerified(orderId: string): Promise<boolean> {
    const result = await this.db.query<{ eligible: boolean }>(
      `SELECT EXISTS (
         SELECT 1
         FROM orders o
         JOIN invoices i ON i.order_id = o.id AND i.invoice_type = 'initial_order'
         JOIN payment_records p ON p.invoice_id = i.id AND p.order_id = o.id AND p.status = 'verified'
         JOIN capacity_reservations r ON r.order_id = o.id AND r.status = 'committed'
         WHERE o.id = $1
           AND o.status IN ('payment_verified','provisioning','provisioning_failed','active','suspended','completed')
           AND o.payment_verified_at IS NOT NULL
           AND o.provisioning_eligible_at IS NOT NULL
           AND i.status = 'paid'
           AND i.amount_paid = i.total
           AND p.amount = i.total
           AND p.currency = i.currency
       ) AS eligible`,
      [orderId],
    );
    return result.rows[0]?.eligible === true;
  }

  private toProviderConfig(config: Record<string, unknown>) {
    const vmConfig = {
      cpuCores: Number(config.cpuCores ?? config.cpu_cores),
      ramGb: Number(config.ramGb ?? config.ram_gb),
      storageGb: Number(config.storageGb ?? config.storage_gb),
      os: String(config.operatingSystem ?? config.operating_system ?? ""),
    };
    if (![vmConfig.cpuCores, vmConfig.ramGb, vmConfig.storageGb].every((value) => Number.isInteger(value) && value > 0) || !vmConfig.os) throw new BadRequestException("Persisted order VM configuration is invalid");
    return vmConfig;
  }

  private async assertProviderOrderAccess(user: AuthenticatedPrincipal, orderId: string): Promise<void> {
    const result = await this.db.query<{ organization_id: string }>(`SELECT organization_id FROM orders WHERE id = $1`, [orderId]);
    if (!result.rows[0]) throw new NotFoundException("Order not found");
    await this.authorization.assertOrganizationMember(user.userId, result.rows[0].organization_id);
  }
}
