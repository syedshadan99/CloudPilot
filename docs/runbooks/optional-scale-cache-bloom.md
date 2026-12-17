# Optional scale, cache, and Bloom runbook

All three enhancements are disabled in the normal `compose.yaml` path. No database volume reset is required to enable or disable them.

## Scale overlay

Use `docker compose -f compose.yaml -f compose.scale.yaml config` first; confirm that only `proxy` publishes `${API_PORT}` and that `db` and `redis` have no host ports. Then start the overlay with `docker compose -f compose.yaml -f compose.scale.yaml up -d --build --scale api=2`. The API process has no worker timers; run at most one separately controlled worker.

The proxy forwards cookies, CSRF and idempotency headers without retries of unsafe requests. Restore the normal topology with `docker compose -f compose.yaml -f compose.scale.yaml down` followed by `docker compose up -d`; this retains `postgres-data`.

## Redis pilots

Set `CP_REDIS_ENABLED=true` plus either `CP_CACHE_ENABLED=true` or `CP_BLOOM_ENABLED=true` only in an environment-specific secret store. `CP_BLOOM_MODE` must remain `shadow`. Cache TTL defaults to 45 seconds. Disable either feature by setting its flag to `false` and restarting API replicas. Redis is private and disposable; do not use `FLUSHALL` or expose it.

Before enabling Bloom, run `COMMAND INFO BF.RESERVE BF.ADD BF.EXISTS` against the Redis Stack service. If any command is absent, leave the Bloom flag off. Rebuild is lazy and bounded by the active customer-visible template catalog; a missing/incomplete filter is bypassed.

Verify one replica failure, Redis outage fallback, and that `/health` and `/health/db` retain their response shapes. Measure cold and warm runs against the same synthetic dataset before claiming an improvement.
