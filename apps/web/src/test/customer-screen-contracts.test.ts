import { afterEach, describe, expect, it, vi } from "vitest";
import { portalRequest } from "../lib/api/client";
import { portalApi } from "../lib/api/portal";

afterEach(() => vi.unstubAllGlobals());

function transport(payloads: unknown[] = []) {
  const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => {
    const payload = payloads.shift() ?? {};
    return Promise.resolve(new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } }));
  });
  vi.stubGlobal("document", { cookie: "cloudpilot_csrf=screen-test" });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("C01-C25 API integration sentinels", () => {
  it("C01 loads overview sources without a caller-selected account scope", async () => {
    const fetchMock = transport([{}, { data: [], pagination: { page: 1, pageSize: 25, total: 0 } }, [], { data: [], pagination: { page: 1, pageSize: 25, total: 0 } }, { unreadCount: 0 }]);
    await Promise.all([portalApi.account(), portalApi.orders(), portalApi.vms(), portalApi.invoices(), portalApi.unreadCount()]);
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      "/api/v1/users/me", "/api/v1/orders?page=1&pageSize=25", "/api/v1/vms", "/api/v1/invoices?page=1&pageSize=25", "/api/v1/notifications/unread-count",
    ]);
  });

  it("C02 sends the persisted concurrency token with onboarding updates", async () => {
    const fetchMock = transport([{ currentStep: "workload", concurrencyToken: "v1" }]);
    await portalApi.updateOnboarding({ currentStep: "workload", concurrencyToken: "v1", status: "in_progress", responses: { workloadType: "web hosting" } });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("/api/v1/onboarding");
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toMatchObject({ concurrencyToken: "v1", responses: { workloadType: "web hosting" } });
  });

  it("C03 serializes supported catalog filters and omits blank optional values", async () => {
    const fetchMock = transport([{ data: [], pagination: { page: 2, pageSize: 24, total: 0 } }]);
    await portalApi.templates(2, 24, { operatingSystem: "Ubuntu 24.04 LTS", availability: "available", region: "" });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/v1/vm-templates?page=2&pageSize=24&operatingSystem=Ubuntu+24.04+LTS&availability=available");
  });

  it("C05 creates a session and sends only message content for chat messages", async () => {
    const fetchMock = transport([{ id: "session-1" }, { userMessage: { id: "m1" }, assistantMessage: { id: "m2" }, requirements: null }]);
    await portalApi.createSession("customer-1", "Customer negotiation");
    await portalApi.message("session-1", "Need a web server");
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/v1/chat/sessions");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ customerId: "customer-1", title: "Customer negotiation" });
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe("/api/v1/chat/sessions/session-1/messages");
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ content: "Need a web server" });
  });

  it("C08 uses the caller's stable key for offer confirmation retries", async () => {
    const fetchMock = transport([{ order: { id: "order-1" }, invoice: { id: "invoice-1" } }, { order: { id: "order-1" }, invoice: { id: "invoice-1" } }]);
    await portalApi.confirmOffer("offer-1", "logical-confirm-1");
    await portalApi.confirmOffer("offer-1", "logical-confirm-1");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchMock.mock.calls) expect(init?.headers).toMatchObject({ "Idempotency-Key": "logical-confirm-1", "X-CSRF-Token": "screen-test" });
  });

  it("C11-C12 list VMs without identity query input and post lifecycle actions to the selected VM", async () => {
    const fetchMock = transport([[], { id: "vm-1", state: "STOPPING" }]);
    await portalApi.vms();
    await portalApi.vmAction("vm-1", "stop");
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/v1/vms");
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe("/api/v1/vms/vm-1/stop");
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe("POST");
  });

  it("C13 stays read-only and C14 requests the selected VM's bounded samples", async () => {
    const fetchMock = transport([{ vm: { id: "vm-1", state: "RUNNING" }, events: [] }, []]);
    await portalApi.vm("vm-1");
    await portalApi.events("vm-1");
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual(["/api/v1/vms/vm-1", "/api/v1/vms/vm-1/events"]);
    expect(fetchMock.mock.calls.every(([, init]) => !init?.method || init.method === "GET")).toBe(true);
    await portalApi.usage("vm-1");
    expect(String(fetchMock.mock.calls[2]?.[0])).toBe("/api/v1/vms/vm-1/usage?limit=48");
  });

  it("C15-C16 preserves currency groups and sends invoice status filters", async () => {
    const fetchMock = transport([{ totals: [{ currency: "USD", issued: "10.00" }, { currency: "PKR", issued: "100.00" }] }, { data: [], pagination: { page: 1, pageSize: 25, total: 0 } }]);
    const summary = await portalApi.billingSummary();
    await portalApi.invoices(1, 25, "paid");
    expect(summary.totals).toHaveLength(2);
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe("/api/v1/invoices?page=1&pageSize=25&status=paid");
  });

  it("C17 keeps a payment idempotency key stable for one unchanged attempt", async () => {
    const fetchMock = transport([{ id: "payment-1" }, { id: "payment-1" }]);
    const attempt = { invoiceId: "invoice-1", amount: "10.00", currency: "USD" };
    await portalApi.simulatedPayment(attempt, "payment-attempt-1");
    await portalApi.simulatedPayment(attempt, "payment-attempt-1");
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.method).toBe("POST");
      expect(init?.headers).toMatchObject({ "Idempotency-Key": "payment-attempt-1" });
      expect(JSON.parse(String(init?.body))).toEqual(attempt);
    }
  });

  it("C18-C19 never adds caller identity to resource-change request payloads", async () => {
    const fetchMock = transport([{ id: "change-1", status: "pending_provider_review" }, { id: "change-1", status: "pending_provider_review" }]);
    await portalApi.createUpgrade("vm-1", { cpuCores: 4, ramGb: 8, storageGb: 100 });
    await portalApi.confirmUpgrade("change-1");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ cpuCores: 4, ramGb: 8, storageGb: 100 });
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({});
  });

  it("C21 sends support content without customer, sender, actor, or role spoofing fields", async () => {
    const fetchMock = transport([{ id: "ticket-1", subject: "Support" }, { id: "message-1" }, { id: "ticket-1", status: "CLOSED" }]);
    await portalApi.createTicket({ subject: "Support", description: "Need help", priority: "HIGH" });
    await portalApi.ticketMessage("ticket-1", "Please help");
    await portalApi.closeTicket("ticket-1");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ subject: "Support", description: "Need help", priority: "HIGH" });
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ message: "Please help" });
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body))).toEqual({ status: "CLOSED" });
    for (const [, init] of fetchMock.mock.calls) expect(String(init?.body)).not.toMatch(/customerId|senderId|actorId|senderRole|actorRole/);
  });

  it("C22 updates the session-owned profile and C23 posts logout-all with CSRF", async () => {
    const fetchMock = transport([{ id: "customer-1", fullName: "Updated" }, {}]);
    await portalRequest("users/me", { method: "PATCH", body: { fullName: "Updated" } });
    await portalRequest("auth/logout-all", { method: "POST", body: {} });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/v1/users/me");
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe("/api/v1/auth/logout-all");
    expect(fetchMock.mock.calls[1]?.[1]?.headers).toMatchObject({ "X-CSRF-Token": "screen-test" });
  });

  it("C24 has no fake deactivation mutation and C25 reads the customer-safe projection", async () => {
    const fetchMock = transport([{ data: [{ id: "event-1", label: "Order confirmed" }], pagination: { page: 1, pageSize: 25, total: 1 } }]);
    const result = await portalApi.activity();
    expect(result.data[0]).toMatchObject({ id: "event-1", label: "Order confirmed" });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/v1/users/me/activity?page=1&pageSize=25");
    expect(Object.keys(portalApi)).not.toContain("deactivateAccount");
  });
});
