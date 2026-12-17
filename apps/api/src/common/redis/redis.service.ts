import { Inject, Injectable, Logger, type OnApplicationShutdown } from "@nestjs/common";
import { createClient, type RedisClientType } from "redis";
import { APP_CONFIG, type AppConfig } from "../../config/index.js";

/** Optional, non-authoritative Redis connection. Every operation is fail-open. */
@Injectable()
export class RedisService implements OnApplicationShutdown {
  private readonly logger = new Logger(RedisService.name);
  private client?: RedisClientType;
  private connecting?: Promise<boolean>;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  get enabled(): boolean { return this.config.redis.enabled; }

  async get(key: string): Promise<string | null> { return this.run((client) => client.get(key)); }
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    await this.run(async (client) => { await client.set(key, value, ttlSeconds ? { EX: ttlSeconds } : undefined); });
  }
  async setIfAbsent(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    return (await this.run((client) => client.set(key, value, { EX: ttlSeconds, NX: true }))) === "OK";
  }
  async increment(key: string): Promise<number | null> { return this.run((client) => client.incr(key)); }
  async command(args: string[]): Promise<unknown> { return this.run((client) => client.sendCommand(args)); }

  private async run<T>(operation: (client: RedisClientType) => Promise<T>): Promise<T | null> {
    if (!this.enabled || !(await this.connect())) return null;
    try { return await operation(this.client!); }
    catch (error) {
      this.logger.warn(`Optional Redis operation failed: ${error instanceof Error ? error.name : "unknown error"}`);
      return null;
    }
  }

  private async connect(): Promise<boolean> {
    if (this.client?.isOpen) return true;
    if (this.connecting) return this.connecting;
    this.connecting = (async () => {
      try {
        this.client ??= createClient({
          url: this.config.redis.url,
          disableOfflineQueue: true,
          socket: { connectTimeout: this.config.redis.timeoutMs, reconnectStrategy: (attempt) => attempt > 1 ? new Error("Redis retry limit reached") : 100 },
        });
        this.client.on("error", () => undefined);
        await this.client.connect();
        return true;
      } catch (error) {
        this.logger.warn(`Optional Redis connection unavailable: ${error instanceof Error ? error.name : "unknown error"}`);
        return false;
      } finally { this.connecting = undefined; }
    })();
    return this.connecting;
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.client?.isOpen) await this.client.quit();
  }
}
