import fs from "node:fs";
import path from "node:path";
import { repositoryRoot } from "./docs-contract.mjs";

const migrationsDir = path.join(repositoryRoot, "database", "migrations");
const output = path.join(repositoryRoot, "docs", "database", "schema-dictionary.md");

function splitTopLevel(text) {
  const parts = [];
  let start = 0;
  let depth = 0;
  let quote = null;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === quote && text[index - 1] !== "\\") quote = null;
      continue;
    }
    if (char === "'" || char === '"') { quote = char; continue; }
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (char === "," && depth === 0) { parts.push(text.slice(start, index).trim()); start = index + 1; }
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

function cleanSql(value) {
  return value.replaceAll(/\s+/g, " ").replaceAll("|", "\\|").trim();
}

const tableMap = new Map();
const migrationFiles = fs.readdirSync(migrationsDir).filter((file) => /^\d+_.*\.sql$/.test(file)).sort();
for (const file of migrationFiles) {
  const source = fs.readFileSync(path.join(migrationsDir, file), "utf8");
  const tableRegex = /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+([a-z_][a-z0-9_]*)\s*\(([\s\S]*?)\n\);/gi;
  for (const match of source.matchAll(tableRegex)) {
    const table = match[1];
    const entries = splitTopLevel(match[2]);
    const columns = entries.filter((entry) => !/^(CONSTRAINT|PRIMARY\s+KEY|UNIQUE\s*\(|CHECK\s*\(|EXCLUDE\s+)/i.test(entry));
    tableMap.set(table, { migration: file, columns: columns.map((column) => { const firstSpace = column.search(/\s/); return { name: firstSpace < 0 ? column : column.slice(0, firstSpace), definition: firstSpace < 0 ? "" : cleanSql(column.slice(firstSpace + 1)) }; }) });
  }
}

const tablePurpose = {
  users: "Account identity, role and lifecycle status.", sessions: "Hashed browser sessions and revocation state.", email_verification_tokens: "Hashed, expiring email verification credentials.", password_reset_tokens: "Hashed, expiring password recovery credentials.", organizations: "Provider/customer organization boundary.", organization_members: "Organization-local membership roles.", customer_profiles: "Customer preferences and billing profile.", onboarding_progress: "Resumable customer onboarding state.",
  chat_sessions: "Customer conversation and active-offer state.", chat_messages: "Ordered conversation messages.", vm_requirements: "Structured requirements extracted from a chat session.", provisioning_jobs: "Durable simulated provisioning work.", job_attempts: "Provisioning retry history.", virtual_machines: "Simulated VM resource and lifecycle state.", vm_state_events: "VM lifecycle event history.", usage_records: "Immutable usage intervals and metering evidence.",
  pricing_versions: "Effective-dated provider pricing snapshots.", pricing_rules: "Template/component rate and discount restrictions.", negotiation_policies: "Provider negotiation limits and approval threshold.", vm_templates: "Provider-owned VM catalog entries.", capacity_pools: "Simulated provider capacity pools.", capacity_reservations: "Held, committed or released capacity per order.",
  offers: "Negotiated commercial proposal and immutable price snapshot.", offer_events: "Offer state/event history.", offer_approvals: "Provider review decisions.", negotiation_attempts: "Durable negotiation command and outcome history.", orders: "Customer-confirmed commercial commitment.", order_events: "Order lifecycle event history.",
  billing_accounts: "Customer billing currency, balance and status.", invoices: "Initial, recurring or adjustment invoice headers.", invoice_items: "Invoice line-item accounting detail.", invoice_adjustments: "Authorized invoice corrections.", charge_ledger_entries: "Immutable usage/setup charge source records.", payment_records: "Simulated payment attempts and verification evidence.", billing_periods: "Recurring billing period identity and state.",
  upgrade_requests: "VM resize request and approval lifecycle.", vm_configuration_history: "Effective VM configuration versions.", notifications: "User-facing notifications.", notification_deliveries: "Per-channel notification delivery state.", support_tickets: "Support cases and assignment.", support_messages: "Support conversation messages.", audit_logs: "Business activity and authorization audit records.", idempotency_keys: "Repeat-safe command request hashes and results.", outbox_events: "Transactional events for asynchronous consumers.",
};

let markdown = `# CloudPilot PostgreSQL schema dictionary\n\n`;
markdown += `This source-derived dictionary covers the physical tables created by the numbered SQL migrations. Column definitions are copied from the migration source and normalized only for Markdown display. The conceptual purpose, lifecycle rules and important business invariants are expanded in [data-dictionary.md](data-dictionary.md), [decisions.md](decisions.md), and [schema-erd.md](schema-erd.md). A live catalog comparison is performed by the CP-09 verification runbook when PostgreSQL is available.\n\n`;
markdown += `## Migration coverage\n\n`;
markdown += `| Migration | Tables introduced or altered |\n| --- | --- |\n`;
for (const file of migrationFiles) {
  const tables = [...tableMap.entries()].filter(([, value]) => value.migration === file).map(([table]) => `\`${table}\``);
  markdown += `| \`${file}\` | ${tables.join(", ") || "Constraint/index changes only"} |\n`;
}
markdown += `\n## Table and column reference\n\n`;
for (const [table, value] of [...tableMap.entries()].sort(([left], [right]) => left.localeCompare(right))) {
  markdown += `### \`${table}\`\n\n${tablePurpose[table] ?? "Application table; see the migration and owning module for domain semantics."} Source migration: \`${value.migration}\`.\n\n| Column | Migration definition |\n| --- | --- |\n`;
  for (const column of value.columns) markdown += `| \`${column.name}\` | \`${column.definition.replaceAll("`", "\\`")}\` |\n`;
  markdown += `\n`;
}
markdown += `## Cross-cutting PostgreSQL contracts\n\n`;
markdown += `- Identifiers are UUIDs; timestamps use UTC \`timestamptz\` unless a migration explicitly states otherwise.\n- Financial values use \`numeric(19,4)\`; usage quantities and rates retain the precision defined by their migration. API monetary values are serialized as decimal strings.\n- Recurring invoices may have a null \`order_id\`; provider reporting attributes those invoices through invoice items, charge-ledger entries, VMs and orders.\n- Historical offers, orders, invoices, ledger entries, payments, VM events and audit rows are retained rather than rewritten.\n- Partial/unique indexes and exclusion constraints are part of the business contract; see the numbered migration source for their exact predicates and expressions.\n`;
fs.writeFileSync(output, markdown, "utf8");
console.log(`Wrote ${path.relative(repositoryRoot, output)} for ${tableMap.size} tables from ${migrationFiles.length} migrations`);
