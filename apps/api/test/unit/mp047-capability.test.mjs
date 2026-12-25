import assert from "node:assert/strict";
import test from "node:test";
import { ProvisioningRepository } from "../../dist/modules/provisioning/provisioning.repository.js";
import { ProvisioningService } from "../../dist/modules/provisioning/provisioning.service.js";
import { VmsService } from "../../dist/modules/vms/vms.service.js";

test("provisioning event claims use PostgreSQL row locking and skip competing workers", async () => {
  const statements = [];
  const client = { query: async (sql) => { statements.push(sql); return { rows: [] }; } };
  const db = { transaction: async (callback) => callback(client) };
  const repository = new ProvisioningRepository(db);
  await repository.claimPickable(3);
  assert.match(statements[0], /FOR UPDATE SKIP LOCKED/);
  assert.match(statements[0], /status = 'QUEUED'/);
  assert.match(statements[0], /claimed_at/);
});

test("customer provisioning projection scopes the order to the principal and redacts attempt errors", async () => {
  const calls = [];
  const db = { query: async (sql, values) => {
    calls.push({ sql, values });
    if (calls.length === 1) return { rows: [{ id: "owned-order" }] };
    if (calls.length === 2) return { rows: [{ id: "job-1", status: "FAILED", attempt_count: 1, max_attempts: 3, created_at: new Date(1), updated_at: new Date(2), started_at: new Date(1), completed_at: null }] };
    return { rows: [{ attempt_number: 1, stage_reached: "ALLOCATING", started_at: new Date(1), completed_at: new Date(2), error: "provider host and stack trace" }] };
  } };
  const service = new ProvisioningService({}, {}, db, {}, {});
  const result = await service.getCustomerProgress("customer-a", "owned-order");
  assert.equal(calls[0].values[1], "customer-a");
  assert.equal(result.provisioning.status, "FAILED");
  assert.equal(result.provisioning.retryAvailable, false);
  assert.equal(result.attempts[0].errorCode, "PROVISIONING_ATTEMPT_FAILED");
  assert.equal(JSON.stringify(result).includes("provider host"), false);
});

test("system stop completion writes STOPPED and a system-authored event in one transaction", async () => {
  const statements = [];
  const client = { query: async (sql, values) => { statements.push({ sql, values }); return { rows: [{ id: "vm-1" }] }; } };
  const db = { transaction: async (callback) => callback(client) };
  let stateWrite;
  let eventWrite;
  const repository = {
    updateStateInTransaction: async (_client, id, state, timestamps) => { stateWrite = { id, state, timestamps }; return {}; },
    recordSystemEventInTransaction: async (_client, event) => { eventWrite = event; return {}; },
  };
  const service = new VmsService(repository, db);
  const count = await service.completePendingStops(10);
  assert.equal(count, 1);
  assert.match(statements[0].sql, /state = 'STOPPING'.*FOR UPDATE SKIP LOCKED/s);
  assert.equal(stateWrite.state, "STOPPED");
  assert.ok(stateWrite.timestamps.stopped_at instanceof Date);
  assert.deepEqual(eventWrite, { vmId: "vm-1", fromState: "STOPPING", toState: "STOPPED", action: "STOP", note: "Simulated stop completed by the system" });
});
