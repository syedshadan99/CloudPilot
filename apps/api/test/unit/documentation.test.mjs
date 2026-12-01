import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const checker = path.join(root, "scripts", "docs-check.mjs");
const specPath = path.join(root, "docs", "api", "openapi.yaml");

test("CP-09 documentation checker accepts the generated contract", () => {
  execFileSync(process.execPath, [checker], { cwd: root, encoding: "utf8" });
});

test("CP-09 documentation checker rejects an invented route fixture", () => {
  const temporaryPath = path.join(os.tmpdir(), `cloudpilot-cp09-openapi-${process.pid}.yaml`);
  const document = YAML.parse(fs.readFileSync(specPath, "utf8"));
  document.paths["/api/v1/not-implemented"] = {
    get: { operationId: "inventedRoute", responses: { 200: { description: "bad fixture" } } },
  };
  fs.writeFileSync(temporaryPath, YAML.stringify(document, { lineWidth: 0, aliasDuplicateObjects: false }), "utf8");
  try {
    assert.throws(() => execFileSync(process.execPath, [checker], { cwd: root, env: { ...process.env, CP09_OPENAPI_PATH: temporaryPath }, encoding: "utf8", stdio: "pipe" }), /OpenAPI route is not implemented/);
  } finally {
    fs.rmSync(temporaryPath, { force: true });
  }
});
