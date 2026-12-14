import assert from "node:assert/strict";
import test, { after } from "node:test";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;
const pool = new Pool({
  host: process.env.PGHOST ?? "127.0.0.1",
  port: Number(process.env.PGPORT ?? 5432),
  database: process.env.PGDATABASE ?? "cloudpilot",
  user: process.env.PGUSER ?? "cloudpilot",
  password: process.env.PGPASSWORD ?? "",
});

test("seeded demo password is verifiable by the Node bcrypt implementation", async () => {
  const result = await pool.query("SELECT password_hash FROM users WHERE normalized_email = $1", ["customer.demo@cloudpilot.invalid"]);
  assert.equal(result.rowCount, 1);
  assert.equal(await bcrypt.compare("cloudpilot-demo-only", result.rows[0].password_hash), true);
  assert.equal(await bcrypt.compare("not-the-demo-password", result.rows[0].password_hash), false);
});

test("new customer registration data remains active, unverified and token-free", async () => {
  const client = await pool.connect();
  const userId = randomUUID();
  const email = `registration-${userId}@example.invalid`;
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO users (id, full_name, email, normalized_email, password_hash, role, status, terms_accepted_at)
       VALUES ($1, $2, $3, $3, $4, 'customer', 'active', NOW())`,
      [userId, "Registration Fixture", email, "$2a$10$abcdefghijklmnopqrstuuabcdefghijklmnopqrstuu"],
    );
    await client.query(
      `INSERT INTO customer_profiles (user_id, company_name, workload_type, preferred_currency, billing_email)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, "Fixture Company", "web hosting", "USD", email],
    );
    await client.query(
      `INSERT INTO onboarding_progress (user_id, responses)
       VALUES ($1, $2::jsonb)`,
      [userId, JSON.stringify({ workload: "web hosting", preferred_currency: "USD" })],
    );

    const account = await client.query(
      `SELECT status, email_verified_at FROM users WHERE id = $1`,
      [userId],
    );
    const profile = await client.query("SELECT user_id FROM customer_profiles WHERE user_id = $1", [userId]);
    const onboarding = await client.query("SELECT user_id FROM onboarding_progress WHERE user_id = $1", [userId]);
    const verificationTokens = await client.query("SELECT id FROM email_verification_tokens WHERE user_id = $1", [userId]);
    assert.deepEqual(account.rows[0], { status: "active", email_verified_at: null });
    assert.equal(profile.rowCount, 1);
    assert.equal(onboarding.rowCount, 1);
    assert.equal(verificationTokens.rowCount, 0);
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
  const persisted = await pool.query("SELECT id FROM users WHERE id = $1", [userId]);
  assert.equal(persisted.rowCount, 0);
});

after(async () => pool.end());
