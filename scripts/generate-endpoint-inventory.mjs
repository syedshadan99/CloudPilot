import fs from "node:fs";
import path from "node:path";
import { buildOpenApi, extractRoutes, repositoryRoot } from "./docs-contract.mjs";

const openapi = buildOpenApi();
const idempotentPaths = new Set(["/api/v1/negotiations", "/api/v1/negotiations/{id}/counter", "/api/v1/offers/{id}/decline", "/api/v1/offers/{id}/confirm", "/api/v1/provider/offers/{id}/approve", "/api/v1/provider/offers/{id}/reject", "/api/v1/payments/simulated", "/api/v1/provider/deals/{id}/override"]);
const safeMethods = new Set(["get", "head", "options"]);
const pathFor = (route) => route.path.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
const rows = extractRoutes().map((route) => {
  const pathValue = pathFor(route);
  const operation = openapi.paths[pathValue][route.method];
  const body = operation.requestBody?.content?.["application/json"]?.schema?.$ref?.split("/").at(-1) ?? "—";
  const success = Object.keys(operation.responses).find((status) => /^2/.test(status)) ?? "—";
  const hasProviderRole = route.roles.some((role) => role.startsWith("provider"));
  const ownership = route.path.startsWith("/api/v1/provider/") && hasProviderRole ? "Authenticated provider + service scope" : hasProviderRole && route.roles.includes("customer") ? "Authenticated session principal (self-scoped)" : route.roles.includes("customer") ? "Authenticated customer + aggregate ownership" : route.public || route.versionNeutral ? "Public" : "Session principal (controller/service rules)";
  return `| ${route.method.toUpperCase()} | \`${pathValue}\` | ${route.controller}.${route.methodName} | ${route.source} | ${route.public || route.versionNeutral ? "No" : "Yes"} | ${route.roles.join(", ") || "—"} | ${ownership} | ${!safeMethods.has(route.method) && !route.public && !route.versionNeutral ? "Yes" : "No"} | ${idempotentPaths.has(`${route.method} ${pathValue}`) ? "Yes" : "No"} | \`${body}\` | ${success} |`;
});
const output = path.join(repositoryRoot, "docs", "api", "endpoint-inventory.md");
const markdown = `# Implemented endpoint inventory\n\nThis matrix is generated from the NestJS controller decorators under \`apps/api/src\`. The CP-09 checker compares the resulting method/path set with [openapi.yaml](openapi.yaml), so missing or invented operations fail validation. Authorization and ownership columns summarize controller-level metadata; service-level ownership checks remain authoritative.\n\n| Method | Full path | Controller method | Source | Auth | Global role metadata | Organization/ownership requirement | CSRF | Idempotency | Request DTO/schema | Success |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`;
fs.writeFileSync(output, markdown, "utf8");
console.log(`Wrote ${path.relative(repositoryRoot, output)} for ${rows.length} operations`);
