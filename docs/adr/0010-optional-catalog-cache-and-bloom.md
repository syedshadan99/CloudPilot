# ADR 0010: optional catalog cache and Bloom shadow pilot

Status: accepted for local infrastructure demonstration only.

The customer VM-template list and detail reads remain PostgreSQL-authoritative. Redis is opt-in and disabled by default. Cache keys include environment, API version, customer visibility scope, a generation, and a canonical query digest; template mutations advance the generation only after their transaction returns successfully. Cache failures, malformed values, and misses fall back to the existing read.

The Bloom pilot uses Redis Stack's RedisBloom module and is also disabled by default. It is restricted to validated customer catalog template IDs, has versioned generations, and is shadow-only: its answer is measured against an authoritative PostgreSQL read and cannot change a response or 404. No raw IDs are emitted in metrics or logs.

Neither feature is used for authorization, sessions, CSRF, capacity, offers, payments, billing, VM actions, support, audit, or idempotency.
