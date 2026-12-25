import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const controllerRoot = path.join(repositoryRoot, "apps", "api", "src");

function controllerFiles(directory = controllerRoot) {
  const result = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...controllerFiles(fullPath));
    else if (entry.isFile() && entry.name.endsWith(".controller.ts")) result.push(fullPath);
  }
  return result.sort();
}

function quotedValue(text) {
  const match = text.match(/["']([^"']+)["']/);
  return match?.[1] ?? "";
}

function controllerPath(args) {
  if (/path\s*:/.test(args)) return quotedValue(args.match(/path\s*:\s*(["'][^"']+["'])/)?.[1] ?? "");
  return quotedValue(args);
}

function cleanPath(prefix, route) {
  const joined = [prefix, route].filter(Boolean).join("/").replaceAll(/\/+/g, "/");
  return `/${joined.replace(/^\/+|\/+$/g, "")}`.replace(/^\/$/, "/");
}

function rolesFrom(text) {
  const matches = [...text.matchAll(/@Roles\(([^)]*)\)/g)];
  if (!matches.length) return [];
  return [...matches.at(-1)[1].matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
}

function parseRoutePath(raw) {
  const route = quotedValue(raw.trim());
  return route === "" ? "" : route;
}

export function extractRoutes() {
  const routes = [];
  for (const file of controllerFiles()) {
    const source = fs.readFileSync(file, "utf8");
    const controllers = [...source.matchAll(/@Controller\(([^)]*)\)([\s\S]*?)(?=@Controller\(|$)/g)];
    for (const controllerMatch of controllers) {
      const args = controllerMatch[1];
      const block = controllerMatch[2];
      const controller = (block.match(/export\s+class\s+(\w+)/) ?? [])[1] ?? "UnknownController";
      const firstRoute = block.search(/@(Get|Post|Put|Patch|Delete|Options|Head)\(/);
      const classPrefix = controllerPath(args);
      const classRoles = rolesFrom(firstRoute >= 0 ? block.slice(0, firstRoute) : block);
      const methods = [...block.matchAll(/@(Get|Post|Put|Patch|Delete|Options|Head)\(([^)]*)\)((?:\s*@[^\r\n]+)*)\s*(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(/g)];
      for (const methodMatch of methods) {
        const verb = methodMatch[1].toLowerCase();
        const route = parseRoutePath(methodMatch[2]);
        const decorators = methodMatch[3];
        const methodName = methodMatch[4];
        const absolute = cleanPath(classPrefix, route);
        const versionNeutral = /VERSION_NEUTRAL/.test(args);
        const apiPath = versionNeutral ? absolute : cleanPath("api/v1", absolute);
        const relativeSource = path.relative(repositoryRoot, file).replaceAll("\\", "/");
        routes.push({
          method: verb,
          path: apiPath,
          controller,
          methodName,
          source: relativeSource,
          roles: rolesFrom(decorators) .length ? rolesFrom(decorators) : classRoles,
          public: /@Public\(\)/.test(decorators),
          versionNeutral,
        });
      }
    }
  }
  return routes.sort((left, right) => left.path.localeCompare(right.path) || left.method.localeCompare(right.method));
}

const uuid = { type: "string", format: "uuid" };
const dateTime = { type: "string", format: "date-time" };
const money = { type: "string", pattern: "^(?:0|[1-9]\\d{0,14})(?:\\.\\d{1,4})?$", description: "Exact decimal amount; never a JavaScript binary floating-point number." };
const decimal = { type: "string", pattern: "^(?:0|[1-9]\\d{0,14})(?:\\.\\d{1,4})?$" };
const percent = { type: "string", pattern: "^(?:0|[1-9]\\d?|100)(?:\\.\\d{1,2})?$" };
const object = { type: "object", additionalProperties: true };

function requestSchema(properties, required = []) {
  return { type: "object", additionalProperties: false, properties, ...(required.length ? { required } : {}) };
}

function schemas() {
  const schemas = {
    JsonObject: object,
    ErrorResponse: requestSchema({
      statusCode: { type: "integer" }, error: { type: "string" }, message: { oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }] },
      details: {}, path: { type: "string" }, timestamp: dateTime,
    }, ["statusCode", "error", "message", "path", "timestamp"]),
    PublicUser: requestSchema({
      id: uuid, fullName: { type: "string" }, email: { type: "string", format: "email" }, role: { type: "string", enum: ["customer", "provider_admin", "provider_staff"] }, status: { type: "string", enum: ["pending_verification", "active", "suspended", "deactivated"] }, emailVerifiedAt: { oneOf: [dateTime, { type: "null" }] }, termsAcceptedAt: dateTime, createdAt: dateTime,
    }, ["id", "fullName", "email", "role", "status", "emailVerifiedAt", "termsAcceptedAt", "createdAt"]),
    RegisterResponse: requestSchema({ user: { $ref: "#/components/schemas/PublicUser" }, verificationRequired: { type: "boolean", const: false }, message: { type: "string" } }, ["user", "verificationRequired", "message"]),
    LoginResponse: requestSchema({ user: { $ref: "#/components/schemas/PublicUser" }, session: requestSchema({ expiresAt: dateTime }, ["expiresAt"]) }, ["user", "session"]),
    AccountResponse: requestSchema({ id: uuid, fullName: { type: "string" }, email: { type: "string", format: "email" }, role: { type: "string", enum: ["customer", "provider_admin", "provider_staff"] }, status: { type: "string", enum: ["pending_verification", "active", "suspended", "deactivated"] }, emailVerifiedAt: { oneOf: [dateTime, { type: "null" }] }, termsAcceptedAt: dateTime, createdAt: dateTime, profile: { oneOf: [object, { type: "null" }] } }, ["id", "fullName", "email", "role", "status", "emailVerifiedAt", "termsAcceptedAt", "createdAt", "profile"]),
    PageMeta: requestSchema({ page: { type: "integer", minimum: 1 }, pageSize: { type: "integer", minimum: 1, maximum: 100 }, total: { type: "integer", minimum: 0 } }, ["page", "pageSize", "total"]),
    CustomerProvisioningProjection: requestSchema({
      orderId: uuid,
      provisioning: { oneOf: [requestSchema({ status: { type: "string" }, createdAt: dateTime, updatedAt: dateTime, startedAt: { oneOf: [dateTime, { type: "null" }] }, completedAt: { oneOf: [dateTime, { type: "null" }] }, retryAvailable: { type: "boolean" } }, ["status", "createdAt", "updatedAt", "startedAt", "completedAt", "retryAvailable"]), { type: "null" }] },
      attempts: { type: "array", items: requestSchema({ attemptNumber: { type: "integer" }, stageReached: { oneOf: [{ type: "string" }, { type: "null" }] }, startedAt: dateTime, completedAt: { oneOf: [dateTime, { type: "null" }] }, errorCode: { oneOf: [{ type: "string" }, { type: "null" }] } }, ["attemptNumber", "stageReached", "startedAt", "completedAt", "errorCode"]) },
    }, ["orderId", "provisioning", "attempts"]),
    CustomerActivityItem: requestSchema({ id: uuid, category: { type: "string" }, label: { type: "string" }, entityType: { type: "string" }, entityId: { oneOf: [uuid, { type: "null" }] }, createdAt: dateTime }, ["id", "category", "label", "entityType", "entityId", "createdAt"]),
    CustomerActivityPage: requestSchema({ data: { type: "array", items: { $ref: "#/components/schemas/CustomerActivityItem" } }, pagination: { $ref: "#/components/schemas/PageMeta" } }, ["data", "pagination"]),
    RegisterRequest: requestSchema({ fullName: { type: "string", minLength: 1, maxLength: 200 }, email: { type: "string", format: "email", maxLength: 320 }, password: { type: "string", minLength: 12, maxLength: 128, format: "password" }, companyName: { type: "string", maxLength: 200 }, workloadType: { type: "string" }, preferredCurrency: { type: "string", enum: ["USD", "EUR", "GBP", "PKR"] }, termsAccepted: { type: "boolean", const: true } }, ["fullName", "email", "password", "workloadType", "preferredCurrency", "termsAccepted"]),
    LoginRequest: requestSchema({ email: { type: "string", format: "email", maxLength: 320 }, password: { type: "string", minLength: 1, maxLength: 128, format: "password" } }, ["email", "password"]),
    EmailCredentialRequest: requestSchema({ email: { type: "string", format: "email", maxLength: 320 } }, ["email"]),
    TokenCredentialRequest: requestSchema({ token: { type: "string", minLength: 43, maxLength: 128 } }, ["token"]),
    ResetPasswordRequest: requestSchema({ token: { type: "string", minLength: 43, maxLength: 128 }, password: { type: "string", minLength: 12, maxLength: 128, format: "password" } }, ["token", "password"]),
    UpdateProfileRequest: requestSchema({ fullName: { type: "string", minLength: 1, maxLength: 200 }, companyName: { type: "string", maxLength: 200 }, workloadType: { type: "string" }, billingEmail: { type: "string", format: "email" }, preferredCurrency: { type: "string", enum: ["USD", "EUR", "GBP", "PKR"] }, timezone: { type: "string" } }),
    UpdateOnboardingRequest: requestSchema({ currentStep: { type: "string" }, workloadType: { type: "string" }, durationDays: { type: "integer", minimum: 1, maximum: 3650 }, billingCycle: { type: "string", enum: ["hourly", "daily", "monthly"] }, technicalLevel: { type: "string" }, preferredCurrency: { type: "string", enum: ["USD", "EUR", "GBP", "PKR"] }, skip: { type: "boolean" } }),
    CreateSessionRequest: requestSchema({ customerId: { type: "string", minLength: 1, maxLength: 100, description: "Ignored in favor of the authenticated user by the controller." }, title: { type: "string", maxLength: 200 } }, ["customerId"]),
    CreateMessageRequest: requestSchema({ content: { type: "string", minLength: 1, maxLength: 8000 } }, ["content"]),
    UpdateRequirementsRequest: requestSchema({ cpuCores: { type: "integer" }, ramGb: { type: "integer" }, storageGb: { type: "integer" }, os: { type: "string", maxLength: 100 }, durationDays: { type: "integer" }, billingCycle: { type: "string", enum: ["hourly", "daily", "monthly"] }, useCase: { type: "string", maxLength: 500 }, notes: { type: "string", maxLength: 1000 } }),
    StartNegotiationRequest: requestSchema({ chatSessionId: uuid, requestedDiscountPercent: percent, requestedPrice: decimal, reason: { type: "string" } }, ["chatSessionId"]),
    CounterNegotiationRequest: requestSchema({ requestedDiscountPercent: percent, requestedPrice: decimal, reason: { type: "string" } }),
    OfferDecisionRequest: requestSchema({ reason: { type: "string", minLength: 1, maxLength: 1000 } }, ["reason"]),
    DeclineOfferRequest: requestSchema({ reason: { type: "string", maxLength: 1000 } }),
    QuoteRequest: requestSchema({ templateId: uuid, organizationId: uuid, cpuCores: { type: "integer", minimum: 1, maximum: 64 }, ramGb: { type: "integer", minimum: 1, maximum: 512 }, storageGb: { type: "integer", minimum: 1, maximum: 10240 }, storageType: { type: "string" }, operatingSystem: { type: "string" }, bandwidthMbps: { type: "integer" }, region: { type: "string", pattern: "^[a-z0-9][a-z0-9-]{0,62}$" }, billingCycle: { type: "string", enum: ["hourly", "daily", "monthly"] }, rentalDurationDays: { type: "integer", minimum: 1, maximum: 3650 } }, ["billingCycle", "rentalDurationDays"]),
    CreatePricingVersionRequest: requestSchema({ organizationId: uuid, versionName: { type: "string", minLength: 1, maxLength: 120 }, currency: { type: "string", enum: ["USD", "EUR", "GBP", "PKR"] }, effectiveFrom: dateTime, effectiveTo: dateTime }, ["organizationId", "versionName", "currency", "effectiveFrom"]),
    UpdatePricingVersionRequest: requestSchema({ versionName: { type: "string", minLength: 1, maxLength: 120 }, currency: { type: "string", enum: ["USD", "EUR", "GBP", "PKR"] }, effectiveFrom: dateTime, effectiveTo: dateTime }),
    CreatePricingRuleRequest: requestSchema({ vmTemplateId: uuid, ruleType: { type: "string", enum: ["template_base", "cpu_addon", "ram_addon", "storage_addon", "bandwidth_addon", "custom"] }, hourlyRate: decimal, dailyRate: decimal, monthlyRate: decimal, unitPrice: decimal, minimumPrice: decimal, maximumDiscountPercent: decimal, metadata: object }, ["ruleType"]),
    UpdatePricingRuleRequest: requestSchema({ hourlyRate: decimal, dailyRate: decimal, monthlyRate: decimal, unitPrice: decimal, minimumPrice: decimal, maximumDiscountPercent: decimal, metadata: object }),
    CreatePolicyRequest: requestSchema({ organizationId: uuid, name: { type: "string", minLength: 1, maxLength: 120 }, maximumDiscountPercent: decimal, minimumPrice: decimal, approvalThreshold: decimal, maximumAttempts: { type: "integer", minimum: 1, maximum: 50 }, effectiveFrom: dateTime, effectiveTo: dateTime }, ["organizationId", "name", "maximumDiscountPercent", "minimumPrice", "approvalThreshold", "maximumAttempts", "effectiveFrom"]),
    UpdatePolicyRequest: requestSchema({ name: { type: "string", minLength: 1, maxLength: 120 }, maximumDiscountPercent: decimal, minimumPrice: decimal, approvalThreshold: decimal, maximumAttempts: { type: "integer", minimum: 1, maximum: 50 }, effectiveFrom: dateTime, effectiveTo: dateTime }),
    PolicyEvaluationRequest: requestSchema({ organizationId: uuid, basePrice: decimal, proposedPrice: decimal, discountPercent: decimal, currency: { type: "string", enum: ["USD", "EUR", "GBP", "PKR"] }, pricingRuleMinimumPrice: decimal, pricingRuleMaximumDiscountPercent: decimal }, ["organizationId", "basePrice", "proposedPrice", "discountPercent", "currency"]),
    CreateVmTemplateRequest: requestSchema({ organizationId: uuid, name: { type: "string", minLength: 1, maxLength: 120 }, slug: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 120 }, description: { type: "string", maxLength: 2000 }, cpuCores: { type: "integer", minimum: 1, maximum: 64 }, ramGb: { type: "integer", minimum: 1, maximum: 512 }, storageGb: { type: "integer", minimum: 1, maximum: 10240 }, storageType: { type: "string" }, operatingSystem: { type: "string" }, bandwidthMbps: { type: "integer" }, region: { type: "string" }, availability: { type: "string" }, active: { type: "boolean" }, pricingVersionId: uuid, capacityPoolId: uuid }, ["organizationId", "name", "slug", "cpuCores", "ramGb", "storageGb", "storageType", "operatingSystem", "bandwidthMbps", "region"]),
    UpdateVmTemplateRequest: requestSchema({ name: { type: "string", minLength: 1, maxLength: 120 }, description: { type: "string", maxLength: 2000 }, cpuCores: { type: "integer" }, ramGb: { type: "integer" }, storageGb: { type: "integer" }, storageType: { type: "string" }, operatingSystem: { type: "string" }, bandwidthMbps: { type: "integer" }, region: { type: "string" }, availability: { type: "string" }, active: { type: "boolean" }, pricingVersionId: uuid, capacityPoolId: uuid }),
    CreateCapacityPoolRequest: requestSchema({ organizationId: uuid, name: { type: "string", minLength: 1, maxLength: 120 }, region: { type: "string" }, totalCpuCores: { type: "integer", minimum: 1 }, totalRamGb: { type: "integer", minimum: 1 }, totalStorageGb: { type: "integer", minimum: 1 }, available: { type: "boolean" } }, ["organizationId", "name", "region", "totalCpuCores", "totalRamGb", "totalStorageGb"]),
    UpdateCapacityPoolRequest: requestSchema({ name: { type: "string", minLength: 1, maxLength: 120 }, region: { type: "string" }, totalCpuCores: { type: "integer", minimum: 1 }, totalRamGb: { type: "integer", minimum: 1 }, totalStorageGb: { type: "integer", minimum: 1 }, available: { type: "boolean" } }),
    CreatePaymentRequest: requestSchema({ invoiceId: uuid, amount: money, currency: { type: "string", pattern: "^[A-Z]{3}$" } }, ["invoiceId", "amount", "currency"]),
    ProviderOverrideRequest: requestSchema({ discountPercent: percent, reason: { type: "string", minLength: 1, maxLength: 1000 } }, ["discountPercent", "reason"]),
    CreateProvisioningJobRequest: requestSchema({ orderId: uuid }, ["orderId"]),
    CreateTicketRequest: requestSchema({ customerId: { type: "string" }, subject: { type: "string" }, description: { type: "string" }, priority: { type: "string", enum: ["LOW", "MEDIUM", "HIGH", "URGENT"] } }, ["customerId", "subject", "description"]),
    AddTicketMessageRequest: requestSchema({ senderId: { type: "string" }, senderRole: { type: "string" }, message: { type: "string" } }, ["senderId", "senderRole", "message"]),
    UpdateTicketStatusRequest: requestSchema({ actorId: { type: "string" }, actorRole: { type: "string" }, status: { type: "string", enum: ["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED"] }, resolutionNotes: { type: "string" } }, ["actorId", "actorRole", "status"]),
    AssignTicketRequest: requestSchema({ providerId: { type: "string" }, assignedTo: { type: "string" } }, ["providerId", "assignedTo"]),
    CreateUpgradeRequest: requestSchema({ cpuCores: { type: "integer", minimum: 1, maximum: 64 }, ramGb: { type: "integer", minimum: 1, maximum: 512 }, storageGb: { type: "integer", minimum: 10, maximum: 10240 } }, ["cpuCores", "ramGb", "storageGb"]),
    RejectUpgradeRequest: requestSchema({ reason: { type: "string" } }),
    JsonArray: { type: "array", items: object },
  };
  return schemas;
}

const exactBodies = new Map([
  ["post /api/v1/auth/register", "RegisterRequest"], ["post /api/v1/auth/login", "LoginRequest"], ["post /api/v1/auth/verify-email", "TokenCredentialRequest"], ["post /api/v1/auth/resend-verification", "EmailCredentialRequest"], ["post /api/v1/auth/forgot-password", "EmailCredentialRequest"], ["post /api/v1/auth/reset-password", "ResetPasswordRequest"],
  ["patch /api/v1/users/me", "UpdateProfileRequest"], ["patch /api/v1/onboarding", "UpdateOnboardingRequest"], ["post /api/v1/chat/sessions", "CreateSessionRequest"], ["post /api/v1/chat/sessions/{id}/messages", "CreateMessageRequest"], ["put /api/v1/chat/sessions/{id}/requirements", "UpdateRequirementsRequest"],
  ["post /api/v1/negotiations", "StartNegotiationRequest"], ["post /api/v1/negotiations/{id}/counter", "CounterNegotiationRequest"], ["post /api/v1/offers/{id}/decline", "DeclineOfferRequest"], ["post /api/v1/provider/offers/{id}/approve", "OfferDecisionRequest"], ["post /api/v1/provider/offers/{id}/reject", "OfferDecisionRequest"],
  ["post /api/v1/pricing/quotes", "QuoteRequest"], ["post /api/v1/pricing/versions", "CreatePricingVersionRequest"], ["patch /api/v1/pricing/versions/{id}", "UpdatePricingVersionRequest"], ["post /api/v1/pricing/versions/{id}/rules", "CreatePricingRuleRequest"], ["patch /api/v1/pricing/versions/{id}/rules/{ruleId}", "UpdatePricingRuleRequest"], ["post /api/v1/provider/negotiation-policies", "CreatePolicyRequest"], ["patch /api/v1/provider/negotiation-policies/{id}", "UpdatePolicyRequest"], ["post /api/v1/provider/negotiation-policies/evaluate", "PolicyEvaluationRequest"],
  ["post /api/v1/provider/vm-templates", "CreateVmTemplateRequest"], ["patch /api/v1/provider/vm-templates/{id}", "UpdateVmTemplateRequest"], ["post /api/v1/provider/capacity-pools", "CreateCapacityPoolRequest"], ["patch /api/v1/provider/capacity-pools/{id}", "UpdateCapacityPoolRequest"], ["post /api/v1/payments/simulated", "CreatePaymentRequest"], ["post /api/v1/provider/deals/{id}/override", "ProviderOverrideRequest"], ["post /api/v1/provisioning/jobs", "CreateProvisioningJobRequest"],
  ["post /api/v1/support/tickets", "CreateTicketRequest"], ["post /api/v1/support/tickets/{id}/messages", "AddTicketMessageRequest"], ["patch /api/v1/support/tickets/{id}/status", "UpdateTicketStatusRequest"], ["patch /api/v1/support/tickets/{id}/assign", "AssignTicketRequest"], ["post /api/v1/vms/{id}/upgrade-requests", "CreateUpgradeRequest"], ["post /api/v1/upgrade-requests/{id}/reject", "RejectUpgradeRequest"],
]);

function openApiPath(route) {
  return route.path.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
}

function providerReportParameters() {
  return [
    { name: "organizationId", in: "query", required: true, schema: { ...uuid } },
    { name: "from", in: "query", schema: dateTime, description: "UTC inclusive lower bound." },
    { name: "to", in: "query", schema: dateTime, description: "UTC exclusive upper bound; custom windows require both from and to and are limited to 366 days." },
    { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
    { name: "pageSize", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 25 } },
    { name: "status", in: "query", schema: { type: "string" } }, { name: "orderStatus", in: "query", schema: { type: "string" } }, { name: "vmState", in: "query", schema: { type: "string" } }, { name: "invoiceStatus", in: "query", schema: { type: "string" } },
    { name: "customerId", in: "query", schema: { ...uuid } }, { name: "pricingVersionId", in: "query", schema: { ...uuid } }, { name: "vmTemplateId", in: "query", schema: { ...uuid } }, { name: "currency", in: "query", schema: { type: "string", pattern: "^[A-Z]{3}$" } }, { name: "billingCycle", in: "query", schema: { type: "string", enum: ["hourly", "daily", "monthly"] } }, { name: "minDiscountPercent", in: "query", schema: decimal }, { name: "maxDiscountPercent", in: "query", schema: decimal },
  ];
}

function queryParameters(route) {
  const path = openApiPath(route);
  const params = [];
  if (path === "/api/v1/notifications") params.push({ name: "unreadOnly", in: "query", schema: { type: "boolean", default: false } }, { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 50 } });
  if (path === "/api/v1/users/me/activity") params.push({ name: "page", in: "query", schema: { type: "integer", minimum: 1, maximum: 10000, default: 1 } }, { name: "pageSize", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 25 } });
  for (const name of [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1])) params.push({ name, in: "path", required: true, schema: { ...uuid } });
  if (path.startsWith("/api/v1/provider/") || path === "/api/v1/provider" || path.startsWith("/api/v1/provider/analytics/") || path.startsWith("/api/v1/provider/negotiation-policies") || path.startsWith("/api/v1/pricing/versions") || path.startsWith("/api/v1/provider/vm-templates") || path.startsWith("/api/v1/provider/capacity-pools")) {
    params.push(...providerReportParameters());
  }
  if (path === "/api/v1/vm-templates") params.push({ name: "region", in: "query", schema: { type: "string" } }, { name: "operatingSystem", in: "query", schema: { type: "string" } }, { name: "minCpuCores", in: "query", schema: { type: "integer" } }, { name: "minRamGb", in: "query", schema: { type: "integer" } }, { name: "minStorageGb", in: "query", schema: { type: "integer" } }, { name: "storageType", in: "query", schema: { type: "string" } }, { name: "availability", in: "query", schema: { type: "string" } }, { name: "includeUnavailable", in: "query", schema: { type: "boolean", default: false } }, { name: "page", in: "query", schema: { type: "integer", default: 1 } }, { name: "pageSize", in: "query", schema: { type: "integer", default: 25 } });
  if (["/api/v1/offers", "/api/v1/orders", "/api/v1/payments"].includes(path)) params.push({ name: "page", in: "query", schema: { type: "integer", default: 1 } }, { name: "pageSize", in: "query", schema: { type: "integer", default: 25 } });
  if (path === "/api/v1/offers") params.push({ name: "status", in: "query", schema: { type: "string" } }, { name: "chatSessionId", in: "query", schema: { ...uuid } });
  if (path === "/api/v1/payments") params.push({ name: "status", in: "query", schema: { type: "string" } }, { name: "invoiceId", in: "query", schema: { ...uuid } });
  if (path.includes("/billing/charges") || path.endsWith("/billing/usage")) params.push({ name: "page", in: "query", schema: { type: "integer", default: 1 } }, { name: "pageSize", in: "query", schema: { type: "integer", default: 25 } }, { name: "vmId", in: "query", schema: { ...uuid } }, { name: "from", in: "query", schema: dateTime }, { name: "to", in: "query", schema: dateTime });
  if (path === "/api/v1/invoices") params.push({ name: "page", in: "query", schema: { type: "integer", default: 1 } }, { name: "pageSize", in: "query", schema: { type: "integer", default: 25 } }, { name: "status", in: "query", schema: { type: "string" } });
  if (path === "/api/v1/chat/sessions") params.push({ name: "customerId", in: "query", schema: { type: "string" } });
  if (path.includes("/support/tickets")) params.push({ name: "actorId", in: "query", required: path === "/api/v1/support/tickets" && route.method === "get", schema: { type: "string" } }, { name: "role", in: "query", schema: { type: "string" } }, { name: "status", in: "query", schema: { type: "string" } }, { name: "assignedTo", in: "query", schema: { type: "string" } }, { name: "priority", in: "query", schema: { type: "string" } });
  if (path.startsWith("/api/v1/audit/logs")) params.push({ name: "actorId", in: "query", required: true, schema: { type: "string" } }, { name: "role", in: "query", schema: { type: "string" } }, { name: "entityType", in: "query", schema: { type: "string" } }, { name: "entityId", in: "query", schema: { type: "string" } }, { name: "action", in: "query", schema: { type: "string" } }, { name: "limit", in: "query", schema: { type: "integer" } });
  if (path.includes("/usage")) params.push({ name: "limit", in: "query", schema: { type: "integer", default: 48 } });
  if (path.includes("capacity-pools") && path.endsWith("availability")) params.push({ name: "cpuCores", in: "query", required: true, schema: { type: "integer" } }, { name: "ramGb", in: "query", required: true, schema: { type: "integer" } }, { name: "storageGb", in: "query", required: true, schema: { type: "integer" } }, { name: "region", in: "query", required: true, schema: { type: "string" } });
  return params;
}

function bodySchema(route) {
  const key = `${route.method} ${openApiPath(route)}`;
  if (exactBodies.has(key)) return exactBodies.get(key);
  if (route.method === "post" && route.path === "/api/v1/audit/logs") return "JsonObject";
  return undefined;
}

function responseSchema(route) {
  const path = openApiPath(route);
  if (path === "/api/v1/auth/register") return "RegisterResponse";
  if (path === "/api/v1/auth/login") return "LoginResponse";
  if (path === "/api/v1/auth/me") return "AccountResponse";
  if (path === "/api/v1/users/me/activity") return "CustomerActivityPage";
  if (path === "/api/v1/orders/{id}/provisioning") return "CustomerProvisioningProjection";
  return "JsonObject";
}

function operation(route) {
  const path = openApiPath(route);
  const id = `${route.controller}_${route.methodName}`.replace(/[^A-Za-z0-9_]/g, "_");
  const publicRoute = route.public || route.versionNeutral;
  const op = {
    tags: [route.controller.replace(/Controller$/, "")],
    operationId: id,
    summary: `${route.method.toUpperCase()} ${path}`,
    description: route.versionNeutral ? "Infrastructure endpoint; excluded from the /api/v1 prefix." : `Implemented by ${route.source} (${route.controller}.${route.methodName}).`,
    ...(route.roles.length ? { "x-cloudpilot-roles": route.roles } : {}),
    ...(publicRoute ? {} : { security: [{ cookieSession: [] }] }),
    parameters: queryParameters(route),
    responses: {
      [route.versionNeutral && path === "/health/db" ? "200" : route.method === "post" && !["/api/v1/auth/login", "/api/v1/auth/logout", "/api/v1/auth/logout-all", "/api/v1/auth/verify-email", "/api/v1/auth/resend-verification", "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password"].includes(path) ? "201" : "200"]: { description: "Successful response", content: { "application/json": { schema: { $ref: `#/components/schemas/${responseSchema(route)}` } } } },
      ...(publicRoute ? {} : { "401": { $ref: "#/components/responses/Unauthorized" }, "403": { $ref: "#/components/responses/Forbidden" } }),
      "400": { $ref: "#/components/responses/BadRequest" },
      ...(path.includes("/{id}") || path.includes("/{orderId}") || path.includes("/{entityId}") ? { "404": { $ref: "#/components/responses/NotFound" } } : {}),
      ...(route.method !== "get" && !publicRoute ? { "409": { $ref: "#/components/responses/Conflict" } } : {}),
    },
  };
  const schema = bodySchema(route);
  if (schema) op.requestBody = { required: true, content: { "application/json": { schema: { $ref: `#/components/schemas/${schema}` } } } };
  const csrfExempt = ["/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/verify-email", "/api/v1/auth/resend-verification", "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password"];
  if (["post", "put", "patch", "delete"].includes(route.method) && !route.versionNeutral && !csrfExempt.includes(path)) op.parameters.push({ $ref: "#/components/parameters/CsrfToken" });
  if (["post", "put", "patch"].includes(route.method) && ["/api/v1/negotiations", "/api/v1/negotiations/{id}/counter", "/api/v1/offers/{id}/decline", "/api/v1/provider/offers/{id}/approve", "/api/v1/provider/offers/{id}/reject", "/api/v1/payments/simulated", "/api/v1/provider/deals/{id}/override", "/api/v1/offers/{id}/confirm"].includes(path)) op.parameters.push({ $ref: "#/components/parameters/IdempotencyKey" });
  return op;
}

export function buildOpenApi() {
  const routes = extractRoutes();
  const paths = {};
  for (const route of routes) {
    const path = openApiPath(route);
    paths[path] ??= {};
    paths[path][route.method] = operation(route);
  }
  return {
    openapi: "3.0.3",
    info: { title: "CloudPilot Business API", version: "0.1.0", description: "Source-derived contract for the implemented CloudPilot NestJS API. Cloud services and payment settlement are simulated." },
    servers: [{ url: "http://127.0.0.1:3000", description: "Local API" }, { url: "http://localhost:3000", description: "Local browser/API origin" }],
    tags: [{ name: "Health" }, { name: "Auth" }, { name: "Catalog" }, { name: "Pricing" }, { name: "Negotiation" }, { name: "Offers" }, { name: "Orders" }, { name: "Payments" }, { name: "Billing" }, { name: "Provider" }, { name: "Analytics" }, { name: "VMs" }, { name: "Provisioning" }, { name: "Usage" }, { name: "Upgrades" }, { name: "Notifications" }, { name: "Support" }, { name: "Audit" }, { name: "Onboarding" }, { name: "Chat" }],
    paths,
    components: {
      securitySchemes: { cookieSession: { type: "apiKey", in: "cookie", name: "cloudpilot_session", description: "HttpOnly server-side session cookie. The role and organization are read from the session, not from client claims." } },
      parameters: { CsrfToken: { name: "X-CSRF-Token", in: "header", required: true, schema: { type: "string" }, description: "Required on authenticated state-changing requests and must match the cloudpilot_csrf cookie and configured origin." }, IdempotencyKey: { name: "Idempotency-Key", in: "header", required: true, schema: { type: "string", minLength: 8, maxLength: 200 }, description: "Required by repeat-safe commercial/payment commands." } },
      responses: { BadRequest: { description: "Validation or malformed request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }, Unauthorized: { description: "Missing or invalid session", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }, Forbidden: { description: "Role, ownership, organization, CSRF or origin check failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }, NotFound: { description: "Owned resource was not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }, Conflict: { description: "State, uniqueness or idempotency conflict", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } } },
      schemas: schemas(),
    },
  };
}

export function stringifyOpenApi() {
  return YAML.stringify(buildOpenApi(), { lineWidth: 0, aliasDuplicateObjects: false });
}

export { repositoryRoot };
