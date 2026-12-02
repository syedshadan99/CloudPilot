# CloudPilot PostgreSQL schema dictionary

This source-derived dictionary covers the physical tables created by the numbered SQL migrations. Column definitions are copied from the migration source and normalized only for Markdown display. The conceptual purpose, lifecycle rules and important business invariants are expanded in [data-dictionary.md](data-dictionary.md), [decisions.md](decisions.md), and [schema-erd.md](schema-erd.md). A live catalog comparison is performed by the CP-09 verification runbook when PostgreSQL is available.

## Migration coverage

| Migration | Tables introduced or altered |
| --- | --- |
| `0001_chat.sql` | `chat_sessions`, `chat_messages`, `vm_requirements` |
| `0002_provisioning.sql` | `provisioning_jobs`, `job_attempts` |
| `0003_vms_and_usage.sql` | `virtual_machines`, `vm_state_events`, `usage_records` |
| `0004_cloudpilot_foundation.sql` | `users`, `sessions`, `email_verification_tokens`, `password_reset_tokens`, `organizations`, `organization_members`, `customer_profiles`, `onboarding_progress`, `pricing_versions`, `vm_templates`, `pricing_rules`, `negotiation_policies`, `offers`, `offer_events`, `offer_approvals`, `orders`, `order_events`, `billing_accounts`, `invoices`, `charge_ledger_entries`, `invoice_items`, `payment_records`, `invoice_adjustments`, `capacity_pools`, `capacity_reservations`, `upgrade_requests`, `vm_configuration_history`, `notifications`, `notification_deliveries`, `support_tickets`, `support_messages`, `audit_logs`, `idempotency_keys`, `outbox_events` |
| `0005_fix_order_provisioning_failure_gate.sql` | Constraint/index changes only |
| `0006_fix_recurring_invoice_order_check.sql` | Constraint/index changes only |
| `0007_allow_system_vm_state_actors.sql` | Constraint/index changes only |
| `0008_derive_vm_order_from_provisioning_job.sql` | Constraint/index changes only |
| `0009_negotiation_offer_lifecycle.sql` | `negotiation_attempts` |
| `0010_upgrade_requests_compatibility.sql` | Constraint/index changes only |
| `0011_cp07_billing_periods.sql` | `billing_periods` |
| `0012_cp08_reporting_indexes.sql` | Constraint/index changes only |

## Table and column reference

### `audit_logs`

Business activity and authorization audit records. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `actor_id` | `UUID REFERENCES users (id) ON DELETE SET NULL` |
| `organization_id` | `UUID REFERENCES organizations (id) ON DELETE SET NULL` |
| `action` | `TEXT NOT NULL` |
| `entity_type` | `TEXT NOT NULL` |
| `entity_id` | `UUID` |
| `old_data` | `JSONB` |
| `new_data` | `JSONB` |
| `reason` | `TEXT` |
| `request_id` | `TEXT` |
| `ip_address` | `INET` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `billing_accounts`

Customer billing currency, balance and status. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `customer_id` | `UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE RESTRICT` |
| `balance` | `NUMERIC(19,4) NOT NULL DEFAULT 0` |
| `currency` | `CHAR(3) NOT NULL DEFAULT 'USD' CHECK (currency = upper(currency))` |
| `status` | `TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'closed'))` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `billing_periods`

Recurring billing period identity and state. Source migration: `0011_cp07_billing_periods.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `billing_account_id` | `UUID NOT NULL REFERENCES billing_accounts (id) ON DELETE RESTRICT` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `billing_cycle` | `TEXT NOT NULL CHECK (billing_cycle IN ('hourly', 'daily', 'monthly'))` |
| `period_start` | `TIMESTAMPTZ NOT NULL` |
| `period_end` | `TIMESTAMPTZ NOT NULL` |
| `status` | `TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'processing', 'closed', 'failed'))` |
| `invoice_id` | `UUID UNIQUE REFERENCES invoices (id) ON DELETE RESTRICT` |
| `claimed_at` | `TIMESTAMPTZ` |
| `closed_at` | `TIMESTAMPTZ` |
| `last_error` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `capacity_pools`

Simulated provider capacity pools. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `organization_id` | `UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT` |
| `name` | `TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120)` |
| `region` | `TEXT NOT NULL` |
| `total_cpu_cores` | `INTEGER NOT NULL CHECK (total_cpu_cores > 0)` |
| `total_ram_gb` | `INTEGER NOT NULL CHECK (total_ram_gb > 0)` |
| `total_storage_gb` | `INTEGER NOT NULL CHECK (total_storage_gb > 0)` |
| `available` | `BOOLEAN NOT NULL DEFAULT true` |
| `created_by` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `capacity_reservations`

Held, committed or released capacity per order. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `pool_id` | `UUID NOT NULL REFERENCES capacity_pools (id) ON DELETE RESTRICT` |
| `order_id` | `UUID NOT NULL UNIQUE REFERENCES orders (id) ON DELETE RESTRICT` |
| `vm_id` | `UUID REFERENCES virtual_machines (id) ON DELETE SET NULL` |
| `status` | `TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'committed', 'released', 'expired'))` |
| `cpu_cores` | `INTEGER NOT NULL CHECK (cpu_cores > 0)` |
| `ram_gb` | `INTEGER NOT NULL CHECK (ram_gb > 0)` |
| `storage_gb` | `INTEGER NOT NULL CHECK (storage_gb > 0)` |
| `expires_at` | `TIMESTAMPTZ` |
| `committed_at` | `TIMESTAMPTZ` |
| `released_at` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `charge_ledger_entries`

Immutable usage/setup charge source records. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `vm_id` | `UUID` |
| `usage_record_id` | `UUID` |
| `invoice_id` | `UUID REFERENCES invoices (id) ON DELETE RESTRICT` |
| `idempotency_key` | `TEXT NOT NULL` |
| `charge_type` | `TEXT NOT NULL CHECK (charge_type IN ('compute', 'storage', 'network', 'setup', 'addon', 'credit', 'adjustment'))` |
| `quantity` | `NUMERIC(19,6) NOT NULL CHECK (quantity >= 0)` |
| `unit_price` | `NUMERIC(19,4) NOT NULL CHECK (unit_price >= 0)` |
| `amount` | `NUMERIC(19,4) NOT NULL` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `billing_period_start` | `TIMESTAMPTZ NOT NULL` |
| `billing_period_end` | `TIMESTAMPTZ NOT NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `chat_messages`

Ordered conversation messages. Source migration: `0001_chat.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `session_id` | `UUID NOT NULL REFERENCES chat_sessions (id) ON DELETE CASCADE` |
| `role` | `TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system'))` |
| `content` | `TEXT NOT NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |

### `chat_sessions`

Customer conversation and active-offer state. Source migration: `0001_chat.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `customer_id` | `UUID NOT NULL` |
| `state` | `TEXT NOT NULL DEFAULT 'NEW' CHECK (state IN ( 'NEW', 'REQUIREMENTS_COLLECTION', 'CONFIGURATION_RECOMMENDATION', 'PRICE_CALCULATION', 'NEGOTIATION', 'OFFER_READY', 'CUSTOMER_REVIEW', 'ACCEPTED', 'ORDER_CREATED', 'PROVISIONING', 'ACTIVE', 'REJECTED', 'EXPIRED', 'ESCALATED', 'CANCELLED' ))` |
| `title` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |

### `customer_profiles`

Customer preferences and billing profile. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `user_id` | `UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT` |
| `organization_id` | `UUID REFERENCES organizations (id) ON DELETE SET NULL` |
| `company_name` | `TEXT` |
| `workload_type` | `TEXT` |
| `preferred_currency` | `CHAR(3) NOT NULL DEFAULT 'USD' CHECK (preferred_currency = upper(preferred_currency))` |
| `billing_email` | `TEXT` |
| `timezone` | `TEXT NOT NULL DEFAULT 'UTC'` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `email_verification_tokens`

Hashed, expiring email verification credentials. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE` |
| `token_hash` | `TEXT NOT NULL` |
| `expires_at` | `TIMESTAMPTZ NOT NULL` |
| `consumed_at` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `idempotency_keys`

Repeat-safe command request hashes and results. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `scope` | `TEXT NOT NULL` |
| `idempotency_key` | `TEXT NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 8 AND 200)` |
| `request_hash` | `TEXT NOT NULL` |
| `status` | `TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'succeeded', 'failed'))` |
| `response_status` | `INTEGER` |
| `response_body` | `JSONB` |
| `resource_type` | `TEXT` |
| `resource_id` | `UUID` |
| `expires_at` | `TIMESTAMPTZ NOT NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `invoice_adjustments`

Authorized invoice corrections. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `invoice_id` | `UUID NOT NULL REFERENCES invoices (id) ON DELETE RESTRICT` |
| `adjustment_type` | `TEXT NOT NULL CHECK (adjustment_type IN ('credit', 'debit', 'refund', 'tax_correction'))` |
| `amount` | `NUMERIC(19,4) NOT NULL CHECK (amount <> 0)` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `reason` | `TEXT NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 500)` |
| `authorized_by` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `invoice_items`

Invoice line-item accounting detail. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `invoice_id` | `UUID NOT NULL REFERENCES invoices (id) ON DELETE RESTRICT` |
| `line_number` | `INTEGER NOT NULL CHECK (line_number > 0)` |
| `item_type` | `TEXT NOT NULL CHECK (item_type IN ('setup', 'compute', 'storage', 'network', 'addon', 'discount', 'tax', 'credit', 'adjustment'))` |
| `description` | `TEXT NOT NULL CHECK (length(btrim(description)) BETWEEN 1 AND 500)` |
| `quantity` | `NUMERIC(19,6) NOT NULL CHECK (quantity >= 0)` |
| `unit_price` | `NUMERIC(19,4) NOT NULL` |
| `amount` | `NUMERIC(19,4) NOT NULL` |
| `charge_ledger_id` | `UUID REFERENCES charge_ledger_entries (id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `invoices`

Initial, recurring or adjustment invoice headers. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `invoice_number` | `TEXT NOT NULL UNIQUE` |
| `billing_account_id` | `UUID NOT NULL REFERENCES billing_accounts (id) ON DELETE RESTRICT` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `order_id` | `UUID REFERENCES orders (id) ON DELETE RESTRICT` |
| `invoice_type` | `TEXT NOT NULL CHECK (invoice_type IN ('initial_order', 'recurring_usage', 'adjustment'))` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `billing_period_start` | `TIMESTAMPTZ NOT NULL` |
| `billing_period_end` | `TIMESTAMPTZ NOT NULL` |
| `subtotal` | `NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (subtotal >= 0)` |
| `discount_amount` | `NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0)` |
| `tax_amount` | `NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0)` |
| `adjustment_amount` | `NUMERIC(19,4) NOT NULL DEFAULT 0` |
| `total` | `NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (total >= 0)` |
| `amount_paid` | `NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0)` |
| `status` | `TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'void', 'uncollectible'))` |
| `issued_at` | `TIMESTAMPTZ` |
| `due_at` | `TIMESTAMPTZ` |
| `paid_at` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `job_attempts`

Provisioning retry history. Source migration: `0002_provisioning.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `job_id` | `UUID NOT NULL REFERENCES provisioning_jobs(id) ON DELETE CASCADE` |
| `attempt_number` | `INT NOT NULL` |
| `started_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |
| `completed_at` | `TIMESTAMPTZ` |
| `stage_reached` | `TEXT` |
| `error` | `TEXT` |

### `negotiation_attempts`

Durable negotiation command and outcome history. Source migration: `0009_negotiation_offer_lifecycle.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `chat_session_id` | `UUID NOT NULL REFERENCES chat_sessions (id) ON DELETE RESTRICT` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `attempt_number` | `INTEGER NOT NULL CHECK (attempt_number > 0)` |
| `request_kind` | `TEXT NOT NULL CHECK (request_kind IN ('start', 'counter'))` |
| `requested_discount_percent` | `NUMERIC(5,2)` |
| `requested_price` | `NUMERIC(19,4)` |
| `outcome` | `TEXT NOT NULL CHECK (outcome IN ('presented', 'countered', 'pending_provider_review', 'rejected', 'attempt_limit_reached'))` |
| `reason` | `TEXT` |
| `request_snapshot` | `JSONB NOT NULL DEFAULT '{}'::jsonb` |
| `decision_snapshot` | `JSONB NOT NULL DEFAULT '{}'::jsonb` |
| `offer_id` | `UUID REFERENCES offers (id) ON DELETE SET NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `negotiation_policies`

Provider negotiation limits and approval threshold. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `organization_id` | `UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT` |
| `name` | `TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120)` |
| `maximum_discount_percent` | `NUMERIC(5,2) NOT NULL CHECK (maximum_discount_percent BETWEEN 0 AND 100)` |
| `minimum_price` | `NUMERIC(19,4) NOT NULL CHECK (minimum_price >= 0)` |
| `approval_threshold` | `NUMERIC(19,4) NOT NULL CHECK (approval_threshold >= 0)` |
| `maximum_attempts` | `INTEGER NOT NULL DEFAULT 3 CHECK (maximum_attempts BETWEEN 1 AND 50)` |
| `effective_from` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `effective_to` | `TIMESTAMPTZ` |
| `active` | `BOOLEAN NOT NULL DEFAULT true` |
| `created_by` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `notification_deliveries`

Per-channel notification delivery state. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `notification_id` | `UUID NOT NULL REFERENCES notifications (id) ON DELETE RESTRICT` |
| `channel` | `TEXT NOT NULL CHECK (channel IN ('in_app', 'email'))` |
| `status` | `TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled'))` |
| `attempts` | `INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0)` |
| `next_attempt_at` | `TIMESTAMPTZ` |
| `sent_at` | `TIMESTAMPTZ` |
| `last_error` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `notifications`

User-facing notifications. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `notification_type` | `TEXT NOT NULL` |
| `title` | `TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200)` |
| `message` | `TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 5000)` |
| `related_entity_type` | `TEXT` |
| `related_entity_id` | `UUID` |
| `read_at` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `offer_approvals`

Provider review decisions. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `offer_id` | `UUID NOT NULL REFERENCES offers (id) ON DELETE RESTRICT` |
| `reviewer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `decision` | `TEXT NOT NULL CHECK (decision IN ('pending', 'approved', 'rejected'))` |
| `reason` | `TEXT` |
| `decided_at` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `offer_events`

Offer state/event history. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `offer_id` | `UUID NOT NULL REFERENCES offers (id) ON DELETE RESTRICT` |
| `actor_id` | `UUID REFERENCES users (id) ON DELETE SET NULL` |
| `from_status` | `TEXT` |
| `to_status` | `TEXT NOT NULL` |
| `event_type` | `TEXT NOT NULL` |
| `reason` | `TEXT` |
| `metadata` | `JSONB NOT NULL DEFAULT '{}'::jsonb` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `offers`

Negotiated commercial proposal and immutable price snapshot. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `organization_id` | `UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT` |
| `chat_session_id` | `UUID NOT NULL REFERENCES chat_sessions (id) ON DELETE RESTRICT` |
| `pricing_version_id` | `UUID NOT NULL REFERENCES pricing_versions (id) ON DELETE RESTRICT` |
| `negotiation_policy_id` | `UUID NOT NULL REFERENCES negotiation_policies (id) ON DELETE RESTRICT` |
| `vm_template_id` | `UUID REFERENCES vm_templates (id) ON DELETE RESTRICT` |
| `vm_configuration` | `JSONB NOT NULL` |
| `base_price` | `NUMERIC(19,4) NOT NULL CHECK (base_price >= 0)` |
| `discount_percent` | `NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 100)` |
| `discount_amount` | `NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0)` |
| `final_price` | `NUMERIC(19,4) NOT NULL CHECK (final_price >= 0)` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `billing_cycle` | `TEXT NOT NULL CHECK (billing_cycle IN ('hourly', 'daily', 'monthly'))` |
| `rental_duration_days` | `INTEGER NOT NULL CHECK (rental_duration_days > 0)` |
| `status` | `TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'presented', 'countered', 'pending_provider_review', 'approved', 'accepted', 'declined', 'expired', 'rejected', 'cancelled'))` |
| `provider_review_reason` | `TEXT` |
| `presented_at` | `TIMESTAMPTZ` |
| `expires_at` | `TIMESTAMPTZ` |
| `accepted_at` | `TIMESTAMPTZ` |
| `created_by` | `UUID REFERENCES users (id) ON DELETE SET NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `onboarding_progress`

Resumable customer onboarding state. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `user_id` | `UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT` |
| `current_step` | `TEXT NOT NULL DEFAULT 'welcome' CHECK (current_step IN ('welcome', 'workload', 'duration', 'billing', 'expertise', 'recommendation', 'complete'))` |
| `status` | `TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'skipped'))` |
| `responses` | `JSONB NOT NULL DEFAULT '{}'::jsonb` |
| `completed_at` | `TIMESTAMPTZ` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `order_events`

Order lifecycle event history. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `order_id` | `UUID NOT NULL REFERENCES orders (id) ON DELETE RESTRICT` |
| `actor_id` | `UUID REFERENCES users (id) ON DELETE SET NULL` |
| `from_status` | `TEXT` |
| `to_status` | `TEXT NOT NULL` |
| `event_type` | `TEXT NOT NULL` |
| `reason` | `TEXT` |
| `metadata` | `JSONB NOT NULL DEFAULT '{}'::jsonb` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `orders`

Customer-confirmed commercial commitment. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `organization_id` | `UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT` |
| `offer_id` | `UUID NOT NULL UNIQUE REFERENCES offers (id) ON DELETE RESTRICT` |
| `order_number` | `TEXT NOT NULL UNIQUE` |
| `pricing_version_id` | `UUID NOT NULL REFERENCES pricing_versions (id) ON DELETE RESTRICT` |
| `vm_configuration` | `JSONB NOT NULL` |
| `base_price` | `NUMERIC(19,4) NOT NULL CHECK (base_price >= 0)` |
| `discount_amount` | `NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0)` |
| `final_price` | `NUMERIC(19,4) NOT NULL CHECK (final_price >= 0)` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `billing_cycle` | `TEXT NOT NULL CHECK (billing_cycle IN ('hourly', 'daily', 'monthly'))` |
| `rental_duration_days` | `INTEGER NOT NULL CHECK (rental_duration_days > 0)` |
| `status` | `TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'payment_verified', 'provisioning', 'provisioning_failed', 'active', 'suspended', 'cancelled', 'completed'))` |
| `accepted_at` | `TIMESTAMPTZ NOT NULL` |
| `payment_verified_at` | `TIMESTAMPTZ` |
| `provisioning_eligible_at` | `TIMESTAMPTZ` |
| `start_at` | `TIMESTAMPTZ` |
| `end_at` | `TIMESTAMPTZ` |
| `cancelled_at` | `TIMESTAMPTZ` |
| `cancellation_reason` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `organization_members`

Organization-local membership roles. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `organization_id` | `UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT` |
| `user_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `member_role` | `TEXT NOT NULL DEFAULT 'member' CHECK (member_role IN ('owner', 'admin', 'member'))` |
| `joined_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `organizations`

Provider/customer organization boundary. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `name` | `TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 200)` |
| `owner_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `status` | `TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deactivated'))` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `outbox_events`

Transactional events for asynchronous consumers. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `aggregate_type` | `TEXT NOT NULL` |
| `aggregate_id` | `UUID NOT NULL` |
| `event_type` | `TEXT NOT NULL` |
| `deduplication_key` | `TEXT` |
| `payload` | `JSONB NOT NULL` |
| `status` | `TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'published', 'failed'))` |
| `attempts` | `INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0)` |
| `available_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `locked_at` | `TIMESTAMPTZ` |
| `published_at` | `TIMESTAMPTZ` |
| `last_error` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `password_reset_tokens`

Hashed, expiring password recovery credentials. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE` |
| `token_hash` | `TEXT NOT NULL` |
| `expires_at` | `TIMESTAMPTZ NOT NULL` |
| `consumed_at` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `payment_records`

Simulated payment attempts and verification evidence. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `invoice_id` | `UUID NOT NULL REFERENCES invoices (id) ON DELETE RESTRICT` |
| `order_id` | `UUID REFERENCES orders (id) ON DELETE RESTRICT` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `payment_reference` | `TEXT NOT NULL UNIQUE` |
| `provider` | `TEXT NOT NULL DEFAULT 'simulated' CHECK (provider = 'simulated')` |
| `amount` | `NUMERIC(19,4) NOT NULL CHECK (amount > 0)` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `status` | `TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'failed', 'reversed'))` |
| `failure_reason` | `TEXT` |
| `submitted_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `verified_at` | `TIMESTAMPTZ` |
| `reversed_at` | `TIMESTAMPTZ` |
| `verified_by` | `UUID REFERENCES users (id) ON DELETE SET NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `pricing_rules`

Template/component rate and discount restrictions. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `pricing_version_id` | `UUID NOT NULL REFERENCES pricing_versions (id) ON DELETE RESTRICT` |
| `vm_template_id` | `UUID REFERENCES vm_templates (id) ON DELETE RESTRICT` |
| `rule_type` | `TEXT NOT NULL CHECK (rule_type IN ('template_base', 'cpu_addon', 'ram_addon', 'storage_addon', 'bandwidth_addon', 'custom'))` |
| `hourly_rate` | `NUMERIC(19,4) CHECK (hourly_rate IS NULL OR hourly_rate >= 0)` |
| `daily_rate` | `NUMERIC(19,4) CHECK (daily_rate IS NULL OR daily_rate >= 0)` |
| `monthly_rate` | `NUMERIC(19,4) CHECK (monthly_rate IS NULL OR monthly_rate >= 0)` |
| `unit_price` | `NUMERIC(19,4) CHECK (unit_price IS NULL OR unit_price >= 0)` |
| `minimum_price` | `NUMERIC(19,4) CHECK (minimum_price IS NULL OR minimum_price >= 0)` |
| `maximum_discount_percent` | `NUMERIC(5,2) CHECK (maximum_discount_percent IS NULL OR maximum_discount_percent BETWEEN 0 AND 100)` |
| `metadata` | `JSONB NOT NULL DEFAULT '{}'::jsonb` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `pricing_versions`

Effective-dated provider pricing snapshots. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `organization_id` | `UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT` |
| `version_name` | `TEXT NOT NULL CHECK (length(btrim(version_name)) BETWEEN 1 AND 120)` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `effective_from` | `TIMESTAMPTZ NOT NULL` |
| `effective_to` | `TIMESTAMPTZ` |
| `status` | `TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired'))` |
| `created_by` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `provisioning_jobs`

Durable simulated provisioning work. Source migration: `0002_provisioning.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `--` | `References orders(id) — FK added when CP-06 orders table exists. order_id UUID NOT NULL` |
| `--` | `References users(id) — FK added when CP-03 users table exists. customer_id UUID NOT NULL` |
| `--` | `Progress stages from the roadmap (P8): -- Queued → Allocating → Preparing OS → Assigning Network → Booting → Health Check → Ready status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (status IN ( 'QUEUED', 'ALLOCATING', 'PREPARING_OS', 'ASSIGNING_NETWORK', 'BOOTING', 'HEALTH_CHECK', 'READY', 'FAILED', 'CANCELLED' ))` |
| `attempt_count` | `INT NOT NULL DEFAULT 0` |
| `max_attempts` | `INT NOT NULL DEFAULT 3` |
| `last_error` | `TEXT` |
| `--` | `Snapshot of the VM configuration requested (cpu, ram, storage, os). -- Stored as JSONB so the job is self-contained and doesn't depend on -- vm_requirements FK until CP-02 schema is finalised. vm_config JSONB NOT NULL DEFAULT '{}', -- Populated by the SimulatedVmProvider once provisioning succeeds. simulated_vm_id TEXT, simulated_host TEXT, simulated_ip TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), started_at TIMESTAMPTZ, completed_at TIMESTAMPTZ, -- Idempotency: one job per order. UNIQUE (order_id)` |

### `sessions`

Hashed browser sessions and revocation state. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `token_hash` | `TEXT NOT NULL CHECK (length(token_hash) >= 32)` |
| `expires_at` | `TIMESTAMPTZ NOT NULL` |
| `revoked_at` | `TIMESTAMPTZ` |
| `last_seen_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `ip_address` | `INET` |
| `user_agent` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `support_messages`

Support conversation messages. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `ticket_id` | `UUID NOT NULL REFERENCES support_tickets (id) ON DELETE RESTRICT` |
| `author_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `visibility` | `TEXT NOT NULL DEFAULT 'customer' CHECK (visibility IN ('customer', 'internal'))` |
| `body` | `TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 10000)` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `support_tickets`

Support cases and assignment. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `subject` | `TEXT NOT NULL CHECK (length(btrim(subject)) BETWEEN 1 AND 200)` |
| `description` | `TEXT NOT NULL CHECK (length(description) BETWEEN 1 AND 10000)` |
| `priority` | `TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent'))` |
| `status` | `TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed'))` |
| `assigned_to` | `UUID REFERENCES users (id) ON DELETE SET NULL` |
| `related_order_id` | `UUID REFERENCES orders (id) ON DELETE SET NULL` |
| `related_vm_id` | `UUID REFERENCES virtual_machines (id) ON DELETE SET NULL` |
| `related_invoice_id` | `UUID REFERENCES invoices (id) ON DELETE SET NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `closed_at` | `TIMESTAMPTZ` |

### `upgrade_requests`

VM resize request and approval lifecycle. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `customer_id` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `vm_id` | `UUID NOT NULL REFERENCES virtual_machines (id) ON DELETE RESTRICT` |
| `previous_configuration` | `JSONB NOT NULL` |
| `requested_configuration` | `JSONB NOT NULL` |
| `status` | `TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected', 'processing', 'applied', 'failed', 'cancelled'))` |
| `price_difference` | `NUMERIC(19,4) NOT NULL` |
| `currency` | `CHAR(3) NOT NULL CHECK (currency = upper(currency))` |
| `requested_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `approved_at` | `TIMESTAMPTZ` |
| `effective_at` | `TIMESTAMPTZ` |
| `reviewed_by` | `UUID REFERENCES users (id) ON DELETE SET NULL` |
| `failure_reason` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `usage_records`

Immutable usage intervals and metering evidence. Source migration: `0003_vms_and_usage.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `vm_id` | `UUID NOT NULL REFERENCES virtual_machines(id) ON DELETE CASCADE` |
| `--` | `The 1-hour interval this record covers. period_start TIMESTAMPTZ NOT NULL` |
| `period_end` | `TIMESTAMPTZ NOT NULL` |
| `--` | `Simulated resource metrics (labelled as simulated in data). cpu_percent NUMERIC(5,2) NOT NULL CHECK (cpu_percent BETWEEN 0 AND 100)` |
| `ram_percent` | `NUMERIC(5,2) NOT NULL CHECK (ram_percent BETWEEN 0 AND 100)` |
| `disk_read_mb` | `NUMERIC(10,2) NOT NULL CHECK (disk_read_mb >= 0)` |
| `disk_write_mb` | `NUMERIC(10,2) NOT NULL CHECK (disk_write_mb >= 0)` |
| `net_in_mb` | `NUMERIC(10,2) NOT NULL CHECK (net_in_mb >= 0)` |
| `net_out_mb` | `NUMERIC(10,2) NOT NULL CHECK (net_out_mb >= 0)` |
| `--` | `Source label for billing transparency. source TEXT NOT NULL DEFAULT 'simulated'` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |
| `--` | `Idempotency: one record per VM per period. UNIQUE (vm_id, period_start)` |

### `users`

Account identity, role and lifecycle status. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `full_name` | `TEXT NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 200)` |
| `email` | `TEXT NOT NULL` |
| `normalized_email` | `TEXT NOT NULL CHECK (normalized_email = lower(btrim(normalized_email)))` |
| `password_hash` | `TEXT NOT NULL CHECK (length(password_hash) >= 20)` |
| `role` | `TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'provider_admin', 'provider_staff'))` |
| `status` | `TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'active', 'suspended', 'deactivated'))` |
| `email_verified_at` | `TIMESTAMPTZ` |
| `terms_accepted_at` | `TIMESTAMPTZ NOT NULL` |
| `last_login_at` | `TIMESTAMPTZ` |
| `deactivated_at` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `virtual_machines`

Simulated VM resource and lifecycle state. Source migration: `0003_vms_and_usage.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `--` | `Ownership — FK to users(id) added when CP-03 delivers users table. customer_id UUID NOT NULL` |
| `--` | `Link back to the provisioning job that created this VM. provisioning_job_id UUID REFERENCES provisioning_jobs(id) ON DELETE SET NULL` |
| `--` | `VM state machine. TERMINATED is irreversible. state TEXT NOT NULL DEFAULT 'PROVISIONING' CHECK (state IN ( 'PROVISIONING', 'RUNNING', 'STOPPING', 'STOPPED', 'TERMINATED' ))` |
| `--` | `Simulated provider identifiers (populated from provisioning job). simulated_vm_id TEXT UNIQUE` |
| `--` | `e.g. "sim-vm-abc123" hostname TEXT` |
| `--` | `e.g. "sim-vm-abc123.sim.cloudpilot.local" ip_address TEXT` |
| `--` | `e.g. "10.18.62.69" -- Configuration snapshot (cpu, ram, storage, os) stored at creation. vm_config JSONB NOT NULL DEFAULT '{}'` |
| `--` | `Display name editable by owner (rename — not in CP-13 scope, reserved). name TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |
| `--` | `When the VM last started / stopped (for usage metering). started_at TIMESTAMPTZ` |
| `stopped_at` | `TIMESTAMPTZ` |
| `terminated_at` | `TIMESTAMPTZ` |

### `vm_configuration_history`

Effective VM configuration versions. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `vm_id` | `UUID NOT NULL REFERENCES virtual_machines (id) ON DELETE RESTRICT` |
| `upgrade_request_id` | `UUID REFERENCES upgrade_requests (id) ON DELETE RESTRICT` |
| `version_number` | `INTEGER NOT NULL CHECK (version_number > 0)` |
| `configuration` | `JSONB NOT NULL` |
| `effective_from` | `TIMESTAMPTZ NOT NULL` |
| `effective_to` | `TIMESTAMPTZ` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

### `vm_requirements`

Structured requirements extracted from a chat session. Source migration: `0001_chat.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `session_id` | `UUID NOT NULL UNIQUE REFERENCES chat_sessions (id) ON DELETE CASCADE` |
| `cpu_cores` | `INT CHECK (cpu_cores > 0)` |
| `ram_gb` | `INT CHECK (ram_gb > 0)` |
| `storage_gb` | `INT CHECK (storage_gb > 0)` |
| `os` | `TEXT` |
| `duration_days` | `INT CHECK (duration_days > 0)` |
| `billing_cycle` | `TEXT CHECK (billing_cycle IN ('hourly', 'daily', 'monthly'))` |
| `use_case` | `TEXT` |
| `notes` | `TEXT` |
| `source` | `TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('ai', 'manual'))` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |

### `vm_state_events`

VM lifecycle event history. Source migration: `0003_vms_and_usage.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `vm_id` | `UUID NOT NULL REFERENCES virtual_machines(id) ON DELETE CASCADE` |
| `actor_id` | `UUID NOT NULL` |
| `from_state` | `TEXT NOT NULL` |
| `to_state` | `TEXT NOT NULL` |
| `action` | `TEXT NOT NULL CHECK (action IN ('PROVISION','START','STOP','RESTART','TERMINATE'))` |
| `note` | `TEXT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` |

### `vm_templates`

Provider-owned VM catalog entries. Source migration: `0004_cloudpilot_foundation.sql`.

| Column | Migration definition |
| --- | --- |
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| `organization_id` | `UUID NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT` |
| `name` | `TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120)` |
| `slug` | `TEXT NOT NULL CHECK (slug = lower(slug))` |
| `description` | `TEXT` |
| `cpu_cores` | `INTEGER NOT NULL CHECK (cpu_cores > 0 AND cpu_cores <= 256)` |
| `ram_gb` | `INTEGER NOT NULL CHECK (ram_gb > 0 AND ram_gb <= 4096)` |
| `storage_gb` | `INTEGER NOT NULL CHECK (storage_gb > 0 AND storage_gb <= 65536)` |
| `storage_type` | `TEXT NOT NULL DEFAULT 'ssd' CHECK (storage_type IN ('hdd', 'ssd', 'nvme'))` |
| `operating_system` | `TEXT NOT NULL CHECK (length(btrim(operating_system)) BETWEEN 1 AND 120)` |
| `bandwidth_mbps` | `INTEGER NOT NULL DEFAULT 100 CHECK (bandwidth_mbps > 0)` |
| `region` | `TEXT NOT NULL DEFAULT 'simulated-1'` |
| `availability` | `TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'limited', 'unavailable', 'retired'))` |
| `active` | `BOOLEAN NOT NULL DEFAULT true` |
| `current_pricing_version_id` | `UUID REFERENCES pricing_versions (id) ON DELETE SET NULL` |
| `created_by` | `UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

## Cross-cutting PostgreSQL contracts

- Identifiers are UUIDs; timestamps use UTC `timestamptz` unless a migration explicitly states otherwise.
- Financial values use `numeric(19,4)`; usage quantities and rates retain the precision defined by their migration. API monetary values are serialized as decimal strings.
- Recurring invoices may have a null `order_id`; provider reporting attributes those invoices through invoice items, charge-ledger entries, VMs and orders.
- Historical offers, orders, invoices, ledger entries, payments, VM events and audit rows are retained rather than rewritten.
- Partial/unique indexes and exclusion constraints are part of the business contract; see the numbered migration source for their exact predicates and expressions.
