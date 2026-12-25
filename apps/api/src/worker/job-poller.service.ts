import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";
import { ProvisioningService } from "../modules/provisioning/provisioning.service.js";
import { VmsService } from "../modules/vms/vms.service.js";

/**
 * Polls payment eligibility events, provisioning jobs, and pending simulated stops.
 *
 * Design: simple PostgreSQL-backed polling — no Redis, no BullMQ, no external
 * queue. PostgreSQL row claims and unique order/job records make it safe to run
 * in the API process and in the optional worker entry point at the same time.
 */
@Injectable()
export class JobPollerService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(JobPollerService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  /** Poll interval in ms. Override via WORKER_POLL_MS env var. */
  private readonly intervalMs: number;

  constructor(private readonly provisioning: ProvisioningService, private readonly vms: VmsService) {
    this.intervalMs = parseInt(process.env["WORKER_POLL_MS"] ?? "5000", 10);
  }

  onApplicationBootstrap(): void {
    this.logger.log(`Job poller starting — interval ${this.intervalMs}ms`);
    this.timer = setInterval(() => this.tick(), this.intervalMs);
    // Run immediately on startup to pick up any queued jobs from before restart
    void this.tick();
  }

  onApplicationShutdown(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.logger.log("Job poller stopped");
    }
  }

  private async tick(): Promise<void> {
    if (this.running) return; // skip if previous tick is still running
    this.running = true;
    try {
      await this.provisioning.processEligibleEvents();
      await this.provisioning.processNextBatch();
      await this.vms.completePendingStops();
    } catch (err) {
      this.logger.error(
        `Job poller tick error: ${(err as Error).message ?? String(err)}`,
      );
    } finally {
      this.running = false;
    }
  }
}
