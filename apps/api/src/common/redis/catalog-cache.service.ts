import { createHash } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config/index.js";
import { RedisService } from "./redis.service.js";

const CACHE_VERSION = 1;

@Injectable()
export class CatalogCacheService {
  private readonly logger = new Logger(CatalogCacheService.name);
  private hits = 0;
  private misses = 0;
  private readonly namespace: string;

  constructor(private readonly redis: RedisService, @Inject(APP_CONFIG) private readonly config: AppConfig) {
    this.namespace = `cp:${config.env}:v1:catalog`;
  }

  async read<T>(scope: string, query: Record<string, unknown>, load: () => Promise<T>): Promise<T> {
    if (!this.config.catalogCache.enabled) return load();
    const generation = (await this.redis.get(`${this.namespace}:generation`)) ?? "0";
    const canonical = JSON.stringify(Object.keys(query).sort().reduce<Record<string, unknown>>((out, key) => {
      const value = query[key]; if (value !== undefined) out[key] = value; return out;
    }, {}));
    const digest = createHash("sha256").update(`${scope}:${canonical}`).digest("hex");
    const key = `${this.namespace}:${scope}:${generation}:${digest}`;
    const raw = await this.redis.get(key);
    if (raw !== null) {
      try {
        const cached = JSON.parse(raw) as { version: number; value: T };
        if (cached.version === CACHE_VERSION) { this.hits++; return cached.value; }
      } catch { this.logger.warn("Discarded an invalid optional catalog cache value"); }
    }
    this.misses++;
    const value = await load();
    await this.redis.set(key, JSON.stringify({ version: CACHE_VERSION, value }), this.config.catalogCache.ttlSeconds);
    return value;
  }

  async advanceGeneration(): Promise<void> { await this.redis.increment(`${this.namespace}:generation`); }
  metrics(): Readonly<{ hits: number; misses: number }> { return { hits: this.hits, misses: this.misses }; }
}
