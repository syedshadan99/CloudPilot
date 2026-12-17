import assert from "node:assert/strict";
import test from "node:test";
import { CatalogCacheService } from "../../dist/common/redis/catalog-cache.service.js";
import { CatalogBloomService } from "../../dist/common/redis/catalog-bloom.service.js";

const config = (overrides = {}) => ({
  env: "test",
  redis: { enabled: true, url: "redis://unused", timeoutMs: 100 },
  catalogCache: { enabled: true, ttlSeconds: 30 },
  bloom: { enabled: false, mode: "shadow" },
  ...overrides,
});

test("catalog cache preserves disabled parity and caches only a successful loader result", async () => {
  const values = new Map();
  const redis = {
    get: async (key) => values.get(key) ?? null,
    set: async (key, value) => { values.set(key, value); },
    increment: async (key) => { const next = Number(values.get(key) ?? 0) + 1; values.set(key, String(next)); return next; },
  };
  const disabled = new CatalogCacheService(redis, config({ catalogCache: { enabled: false, ttlSeconds: 30 } }));
  let disabledCalls = 0;
  await disabled.read("customer", {}, async () => ({ value: ++disabledCalls }));
  await disabled.read("customer", {}, async () => ({ value: ++disabledCalls }));
  assert.equal(disabledCalls, 2);

  const cache = new CatalogCacheService(redis, config());
  let calls = 0;
  assert.deepEqual(await cache.read("customer", { page: 1 }, async () => ({ value: ++calls })), { value: 1 });
  assert.deepEqual(await cache.read("customer", { page: 1 }, async () => ({ value: ++calls })), { value: 1 });
  assert.equal(calls, 1);
  await cache.advanceGeneration();
  assert.deepEqual(await cache.read("customer", { page: 1 }, async () => ({ value: ++calls })), { value: 2 });
});

test("Bloom shadow mismatch never suppresses the authoritative check", async () => {
  const redis = {
    get: async () => "g1",
    setIfAbsent: async () => false,
    set: async () => undefined,
    command: async (args) => args[0] === "BF.EXISTS" ? 0 : 1,
  };
  const bloom = new CatalogBloomService(redis, config({ bloom: { enabled: true, mode: "shadow" } }));
  let authoritativeCalls = 0;
  await bloom.shadowCheck("40000000-0000-0000-0000-000000000001", async () => { authoritativeCalls++; return true; }, async () => []);
  assert.equal(authoritativeCalls, 1);
  assert.deepEqual(bloom.metrics(), { checks: 1, mismatches: 1 });
});
