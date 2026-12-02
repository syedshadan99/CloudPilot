import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { buildOpenApi, extractRoutes, repositoryRoot } from "./docs-contract.mjs";

const specPath = process.env.CP09_OPENAPI_PATH ? path.resolve(process.env.CP09_OPENAPI_PATH) : path.join(repositoryRoot, "docs", "api", "openapi.yaml");
const spec = YAML.parse(fs.readFileSync(specPath, "utf8"), { maxAliasCount: 10000 });
const failures = [];
const fail = (message) => failures.push(message);

if (spec.openapi !== "3.0.3") fail("OpenAPI version must be 3.0.3");
for (const key of ["info", "servers", "tags", "paths", "components"]) if (!spec[key]) fail(`Missing top-level OpenAPI field: ${key}`);
if (!spec.components?.securitySchemes?.cookieSession) fail("Missing cookieSession security scheme");
if (spec.components?.securitySchemes?.bearer) fail("Bearer authentication must not be advertised");

const routes = extractRoutes();
const expected = new Set(routes.map((route) => `${route.method} ${route.path.replace(/:([A-Za-z0-9_]+)/g, "{$1}")}`));
const documented = new Set();
const operationIds = new Set();
for (const [routePath, pathItem] of Object.entries(spec.paths ?? {})) {
  for (const [method, operation] of Object.entries(pathItem)) {
    if (!["get", "post", "put", "patch", "delete", "options", "head"].includes(method)) continue;
    const key = `${method} ${routePath}`;
    documented.add(key);
    if (!operation.operationId) fail(`Missing operationId: ${key}`);
    else if (operationIds.has(operation.operationId)) fail(`Duplicate operationId: ${operation.operationId}`);
    else operationIds.add(operation.operationId);
    const names = [...routePath.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
    const declared = new Set((operation.parameters ?? []).filter((parameter) => parameter.in === "path").map((parameter) => parameter.name));
    for (const name of names) if (!declared.has(name)) fail(`Missing path parameter ${name}: ${key}`);
  }
}
for (const key of expected) if (!documented.has(key)) fail(`Implemented route is missing from OpenAPI: ${key}`);
for (const key of documented) if (!expected.has(key)) fail(`OpenAPI route is not implemented: ${key}`);

function resolveRef(ref) {
  if (!ref?.startsWith("#/")) return undefined;
  return ref.slice(2).split("/").reduce((value, key) => value?.[key], spec);
}
function walk(value, location = "#") {
  if (!value || typeof value !== "object") return;
  if (value.$ref && !resolveRef(value.$ref)) fail(`Broken reference at ${location}: ${value.$ref}`);
  for (const [key, child] of Object.entries(value)) walk(child, `${location}/${key}`);
}
walk(spec);

const markdownFiles = [path.join(repositoryRoot, "docs", "api", "index.md"), path.join(repositoryRoot, "docs", "api", "request-examples.md"), path.join(repositoryRoot, "docs", "database", "README.md"), path.join(repositoryRoot, "docs", "database", "seed-guide.md"), path.join(repositoryRoot, "docs", "runbooks", "cp09-verification.md")];
for (const file of markdownFiles) {
  if (!fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]+)?\)/g)) {
    const target = match[1];
    if (/^(https?:|mailto:)/.test(target)) continue;
    const resolved = path.resolve(path.dirname(file), target);
    if (!fs.existsSync(resolved)) fail(`Broken Markdown link in ${path.relative(repositoryRoot, file)}: ${target}`);
  }
}

if (!fs.existsSync(path.join(repositoryRoot, "database", "seeds", "001_demo.sql"))) fail("Demo seed file is missing");
const migrationFiles = fs.readdirSync(path.join(repositoryRoot, "database", "migrations")).filter((file) => /^\d+_.*\.sql$/.test(file)).sort();
if (!migrationFiles.length) fail("No numbered migrations found");
const dictionary = fs.readFileSync(path.join(repositoryRoot, "docs", "database", "schema-dictionary.md"), "utf8");
const tableNames = new Set();
for (const file of migrationFiles) {
  const text = fs.readFileSync(path.join(repositoryRoot, "database", "migrations", file), "utf8");
  for (const match of text.matchAll(/CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+([a-z_][a-z0-9_]*)/gi)) tableNames.add(match[1]);
}
for (const table of tableNames) if (!dictionary.includes(`\`${table}\``)) fail(`Schema dictionary does not mention migration table: ${table}`);

if (failures.length) {
  console.error(`docs:check failed with ${failures.length} issue(s)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`docs:check passed: ${routes.length} implemented routes, ${documented.size} documented operations, ${tableNames.size} migration tables, ${migrationFiles.length} migrations`);
}
