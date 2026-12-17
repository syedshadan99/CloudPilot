import { Inject, Injectable, Logger } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config/index.js";
import { RedisService } from "./redis.service.js";

/** RedisBloom hinting for catalog IDs. It never changes the authoritative read. */
@Injectable()
export class CatalogBloomService {
  private readonly logger = new Logger(CatalogBloomService.name);
  private readonly namespace: string;
  private checks = 0;
  private mismatches = 0;
  constructor(private readonly redis: RedisService, @Inject(APP_CONFIG) private readonly config: AppConfig) {
    this.namespace = `cp:${config.env}:v1:catalog:bloom`;
  }

  async shadowCheck(id: string, exists: () => Promise<boolean>, allIds: () => Promise<string[]>): Promise<void> {
    if (!this.config.bloom.enabled || this.config.bloom.mode !== "shadow") return;
    const generation = await this.readyGeneration(allIds);
    if (!generation) return;
    const hint = await this.redis.command(["BF.EXISTS", `${this.namespace}:${generation}`, id]);
    const authoritative = await exists();
    this.checks++;
    if ((Number(hint) === 1) !== authoritative) this.mismatches++;
  }

  async addCommittedTemplate(id: string): Promise<void> {
    if (!this.config.bloom.enabled) return;
    const generation = await this.redis.get(`${this.namespace}:active`);
    if (generation) await this.redis.command(["BF.ADD", `${this.namespace}:${generation}`, id]);
  }
  metrics(): Readonly<{ checks: number; mismatches: number }> { return { checks: this.checks, mismatches: this.mismatches }; }

  private async readyGeneration(allIds: () => Promise<string[]>): Promise<string | null> {
    const active = await this.redis.get(`${this.namespace}:active`);
    if (active) return active;
    const generation = `g${Date.now().toString(36)}`;
    const lock = `${this.namespace}:build-lock`;
    if (!(await this.redis.setIfAbsent(lock, generation, 30))) return null;
    try {
      const key = `${this.namespace}:${generation}`;
      // Redis Stack is required by the Compose overlay; unavailable module commands are advisory failures.
      const reserved = await this.redis.command(["BF.RESERVE", key, "0.01", "1000"]);
      if (reserved === null) return null;
      for (const id of await allIds()) await this.redis.command(["BF.ADD", key, id]);
      // A second stable scan reconciles inserts that raced the first scan. A
      // subsequent insert is also added after its committed template write.
      for (const id of await allIds()) await this.redis.command(["BF.ADD", key, id]);
      // Publish only after the bounded, stable-order source scan has completed.
      await this.redis.set(`${this.namespace}:active`, generation);
      return generation;
    } catch (error) {
      this.logger.warn(`Catalog Bloom build bypassed: ${error instanceof Error ? error.name : "unknown error"}`);
      return null;
    }
  }
}
