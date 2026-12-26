import assert from "node:assert/strict";
import test from "node:test";
import { disposableDatabaseOptions } from "../integration/test-database.mjs";

test("database integration target requires the isolated localhost MP04 database", () => {
  assert.throws(() => disposableDatabaseOptions({}), /Refusing database integration tests/);
  assert.throws(() => disposableDatabaseOptions({
    PGHOST: "127.0.0.1", PGPORT: "5432", PGDATABASE: "cloudpilot", PGUSER: "dev", PGPASSWORD: "secret",
  }), /Refusing database integration tests/);
});

test("database integration target accepts only explicit isolated credentials", () => {
  assert.deepEqual(disposableDatabaseOptions({
    PGHOST: "127.0.0.1", PGPORT: "55432", PGDATABASE: "cloudpilot_mp04_test", PGUSER: "stage", PGPASSWORD: "hidden",
  }), {
    host: "127.0.0.1", port: 55432, database: "cloudpilot_mp04_test", user: "stage", password: "hidden",
  });
  assert.deepEqual(disposableDatabaseOptions({
    CLOUDPILOT_TEST_DATABASE_URL: "postgres://stage:hidden@127.0.0.1:55432/cloudpilot_mp04_test",
  }), { connectionString: "postgres://stage:hidden@127.0.0.1:55432/cloudpilot_mp04_test" });
  assert.throws(() => disposableDatabaseOptions({
    DATABASE_URL: "postgres://dev:secret@127.0.0.1:5432/cloudpilot",
  }), /Refusing database integration tests/);
});
