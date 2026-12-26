import { afterEach, describe, expect, it, vi } from "vitest";
import { portalApi } from "../lib/api/portal";

function respond(payload: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } })));
}

afterEach(() => vi.unstubAllGlobals());

describe("customer acquisition API adapters", () => {
  it("maps authoritative nested offer pricing to the C06/C07 view model", async () => {
    respond({ data: [{ id: "offer-1", status: "presented", configuration: { cpuCores: 4 }, pricing: { basePrice: "20.00", discountAmount: "2.00", finalPrice: "18.00", currency: "USD" } }], pagination: { page: 1, pageSize: 25, total: 1 } });

    const result = await portalApi.offers();

    expect(result.data[0]).toMatchObject({ id: "offer-1", basePrice: "20.00", discountAmount: "2.00", finalPrice: "18.00", currency: "USD", vmConfiguration: { cpuCores: 4 } });
  });

  it("unwraps persisted event envelopes for offer and order timelines", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ offerId: "offer-1", data: [{ id: "oe-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ orderId: "order-1", data: [{ id: "ord-1" }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(portalApi.offerEvents("offer-1")).resolves.toEqual([{ id: "oe-1" }]);
    await expect(portalApi.orderEvents("order-1")).resolves.toEqual([{ id: "ord-1" }]);
  });

  it("maps an order-detail envelope and its initial invoice reference", async () => {
    respond({ order: { id: "order-1", status: "pending_payment", finalPrice: "18.00" }, invoice: { id: "invoice-1", total: "18.00" } });

    await expect(portalApi.order("order-1")).resolves.toMatchObject({ id: "order-1", finalPrice: "18.00", invoiceId: "invoice-1" });
  });

  it("posts formal negotiation using the selected persisted session and configuration", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ negotiationId: "session-1", outcome: "presented", attempt: 1, decision: {}, offer: { id: "offer-1", status: "presented", pricing: { finalPrice: "18.00", currency: "USD" } } }), { status: 201 }));
    vi.stubGlobal("document", { cookie: "" });
    vi.stubGlobal("fetch", fetchMock);

    const result = await portalApi.startNegotiation("session-1", { templateId: "template-1", billingCycle: "monthly", rentalDurationDays: 30 }, "stable-start-key");
    const [, init] = fetchMock.mock.calls[0]!;

    expect(result.offer?.finalPrice).toBe("18.00");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({ "Idempotency-Key": "stable-start-key" });
    expect(JSON.parse(String(init?.body))).toMatchObject({ chatSessionId: "session-1", templateId: "template-1", billingCycle: "monthly", rentalDurationDays: 30 });
  });

  it("preserves the same idempotency key across retries of one offer confirmation", async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => Promise.resolve(new Response(JSON.stringify({ order: { id: "order-1" }, invoice: { id: "invoice-1" } }), { status: 201 })));
    vi.stubGlobal("document", { cookie: "cloudpilot_csrf=test" });
    vi.stubGlobal("fetch", fetchMock);

    await portalApi.confirmOffer("offer-1", "confirm-attempt-1");
    await portalApi.confirmOffer("offer-1", "confirm-attempt-1");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.method).toBe("POST");
      expect(init?.headers).toMatchObject({ "Idempotency-Key": "confirm-attempt-1", "X-CSRF-Token": "test" });
    }
  });

  it("rejects malformed event envelopes instead of rendering them as an empty history", async () => {
    respond({ events: [{ id: "event-1" }] });
    await expect(portalApi.orderEvents("order-1")).rejects.toThrow("unexpected list response");
  });
});
