import assert from "node:assert/strict";
import test from "node:test";
import "reflect-metadata";
import { BadRequestException, ConflictException } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";
import { OnboardingController } from "../../dist/modules/onboarding/onboarding.controller.js";
import { UpdateOnboardingDto } from "../../dist/modules/onboarding/dto/onboarding.dto.js";
import { OnboardingRepository } from "../../dist/modules/onboarding/onboarding.repository.js";
import { OnboardingService } from "../../dist/modules/onboarding/onboarding.service.js";

function row(overrides = {}) {
  return {
    user_id: "user-1",
    current_step: "welcome",
    status: "not_started",
    responses: {},
    completed_at: null,
    updated_at: new Date("2026-11-22T10:00:00.000Z"),
    concurrency_token: "2026-11-22T10:00:00.000000Z",
    ...overrides,
  };
}

function setup(initial = row()) {
  let current = initial;
  const repo = {
    async findByUserId() { return current; },
    async updateProgress(_userId, _expected, buildInput) {
      const input = buildInput(current);
      current = row({ ...current, current_step: input.currentStep, status: input.status, responses: input.responses, updated_at: new Date() });
      return current;
    },
    async complete() {
      if (current.status === "completed") return { progress: current, incomplete: false };
      const required = ["workload", "duration_days", "billing_cycle", "technical_level"];
      if (!required.every((key) => current.responses[key] != null)) return { progress: current, incomplete: true };
      current = row({ ...current, current_step: "complete", status: "completed", completed_at: new Date(), updated_at: new Date() });
      return { progress: current, incomplete: false };
    },
  };
  const identity = { async assertActiveCustomer() {} };
  return { service: new OnboardingService(repo, identity), repo };
}

test("onboarding saves partial progress and supports resume", async () => {
  const { service } = setup();
  const updated = await service.update("user-1", { currentStep: "workload", workloadType: "web hosting" });
  assert.equal(updated.currentStep, "workload");
  assert.equal(updated.responses.workload, "web hosting");
});

test("onboarding rejects step jumps and incomplete completion", async () => {
  const { service } = setup();
  await assert.rejects(
    service.update("user-1", { currentStep: "billing" }),
    (error) => error instanceof BadRequestException,
  );
  await assert.rejects(
    service.complete("user-1"),
    (error) => error instanceof BadRequestException,
  );
});

test("onboarding completion is idempotent after all required answers exist", async () => {
  const { service } = setup(row({
    current_step: "expertise",
    status: "in_progress",
    responses: {
      workload: "web hosting",
      duration_days: 30,
      billing_cycle: "monthly",
      technical_level: "intermediate",
    },
  }));
  const first = await service.complete("user-1");
  const second = await service.complete("user-1");
  assert.equal(first.status, "completed");
  assert.equal(second.status, "completed");
});

test("completed onboarding cannot be mass-edited", async () => {
  const { service } = setup(row({ current_step: "complete", status: "completed", completed_at: new Date() }));
  await assert.rejects(
    service.update("user-1", { workloadType: "custom" }),
    (error) => error instanceof ConflictException,
  );
});

test("controller retains UpdateOnboardingDto as runtime parameter metadata", () => {
  const parameterTypes = Reflect.getMetadata("design:paramtypes", OnboardingController.prototype, "update");
  assert.equal(parameterTypes[1], UpdateOnboardingDto);
});

test("strict DTO validation accepts declared fields and rejects unknown or invalid values", () => {
  const valid = plainToInstance(UpdateOnboardingDto, {
    currentStep: "workload",
    workloadType: "web hosting",
    durationDays: "30",
    billingCycle: "monthly",
    technicalLevel: "intermediate",
    preferredCurrency: "usd",
    skip: false,
    expectedConcurrencyToken: "2026-11-22T10:00:00.123456Z:0123456789abcdef0123456789abcdef",
  });
  assert.deepEqual(validateSync(valid, { whitelist: true, forbidNonWhitelisted: true }), []);
  assert.equal(valid.durationDays, 30);
  assert.equal(valid.preferredCurrency, "USD");

  for (const workloadType of [
    "web hosting", "database server", "development environment", "game server",
    "file storage", "AI/ML workload", "testing environment", "custom",
  ]) {
    const errors = validateSync(plainToInstance(UpdateOnboardingDto, { workloadType }));
    assert.deepEqual(errors, [], `expected workload ${workloadType} to be accepted`);
  }
  for (const billingCycle of ["hourly", "daily", "monthly"]) {
    assert.deepEqual(validateSync(plainToInstance(UpdateOnboardingDto, { billingCycle })), []);
  }
  for (const technicalLevel of ["beginner", "intermediate", "advanced"]) {
    assert.deepEqual(validateSync(plainToInstance(UpdateOnboardingDto, { technicalLevel })), []);
  }
  for (const durationDays of [1, 30, 365, 3650]) {
    assert.deepEqual(validateSync(plainToInstance(UpdateOnboardingDto, { durationDays })), []);
  }

  for (const invalid of [
    { workloadType: "unsupported" },
    { billingCycle: "weekly" },
    { technicalLevel: "expert" },
    { durationDays: 0 },
    { durationDays: 3651 },
    { durationDays: 1.5 },
    { durationDays: "not-a-number" },
    { currentStep: "complete" },
    { expectedConcurrencyToken: 42 },
    { currentStep: "workload", injected: true },
  ]) {
    const errors = validateSync(plainToInstance(UpdateOnboardingDto, invalid), {
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      enableDebugMessages: false,
    });
    assert.ok(errors.length > 0, `expected rejection for ${JSON.stringify(invalid)}`);
  }
});

test("each supported workload can be persisted without losing existing answers", async () => {
  const workloads = [
    "web hosting", "database server", "development environment", "game server",
    "file storage", "AI/ML workload", "testing environment", "custom",
  ];
  for (const workloadType of workloads) {
    const { service } = setup(row({ responses: { duration_days: 30 } }));
    const saved = await service.update("user-1", { currentStep: "workload", workloadType });
    assert.equal(saved.responses.workload, workloadType);
    assert.equal(saved.responses.duration_days, 30);
  }
});

test("legacy requests cannot rewind or overwrite an existing answer without a token", async () => {
  const { service } = setup(row({
    current_step: "duration",
    status: "in_progress",
    responses: { workload: "web hosting", duration_days: 30 },
  }));
  await assert.rejects(
    service.update("user-1", { currentStep: "workload" }),
    (error) => error instanceof ConflictException,
  );
  await assert.rejects(
    service.update("user-1", { currentStep: "billing", workloadType: "database server" }),
    (error) => error instanceof ConflictException,
  );
});

test("current token permits editing a saved answer while preserving other answers", async () => {
  const { service } = setup(row({
    current_step: "workload",
    status: "in_progress",
    responses: { workload: "web hosting", duration_days: 30 },
  }));
  const updated = await service.update("user-1", {
    currentStep: "workload",
    workloadType: "database server",
    expectedConcurrencyToken: "2026-11-22T10:00:00.000000Z:example",
  });
  assert.equal(updated.responses.workload, "database server");
  assert.equal(updated.responses.duration_days, 30);
});

test("onboarding update repository locks and reads/writes on the same transaction client", async () => {
  const calls = [];
  const current = row();
  const client = {
    async query(sql, values) {
      calls.push({ sql, values });
      if (sql.includes("FOR UPDATE")) return { rows: [current] };
      return { rows: [row({ ...current, current_step: values[1], status: values[2], responses: JSON.parse(values[3]), concurrency_token: "2026-11-22T10:00:00.000001Z" })] };
    },
  };
  const db = { async transaction(callback) { return callback(client); } };
  const repository = new OnboardingRepository(db);
  const saved = await repository.updateProgress("user-1", current.concurrency_token, () => ({
    currentStep: "workload",
    status: "in_progress",
    responses: { workload: "web hosting" },
  }));

  assert.equal(calls.length, 2);
  assert.match(calls[0].sql, /FOR UPDATE/);
  assert.match(calls[1].sql, /clock_timestamp\(\)/);
  assert.equal(saved.concurrency_token, "2026-11-22T10:00:00.000001Z");
});

test("stale concurrency token rejects a changed write but accepts an identical retry", async () => {
  const current = row({
    current_step: "workload",
    status: "in_progress",
    responses: { workload: "web hosting" },
    concurrency_token: "2026-11-22T10:00:00.000001Z",
  });
  const client = { async query(sql) { return sql.includes("FOR UPDATE") ? { rows: [current] } : { rows: [current] }; } };
  const repository = new OnboardingRepository({ async transaction(callback) { return callback(client); } });

  await assert.rejects(
    repository.updateProgress("user-1", "2026-11-22T10:00:00.000000Z", () => ({
      currentStep: "workload", status: "in_progress", responses: { workload: "database server" },
    })),
    (error) => error instanceof ConflictException,
  );
  const retry = await repository.updateProgress("user-1", "2026-11-22T10:00:00.000000Z", () => ({
    currentStep: "workload", status: "in_progress", responses: { workload: "web hosting" },
  }));
  assert.equal(retry.responses.workload, "web hosting");
});
