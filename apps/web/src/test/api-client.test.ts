import { afterEach, describe, expect, it, vi } from "vitest";
import { PortalApiError, portalRequest, queryString } from "../lib/api/client";

afterEach(() => vi.unstubAllGlobals());

describe("shared customer API transport", () => {
  it("sends same-origin JSON with cookie credentials and encodes query values", async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("document", { cookie: "cloudpilot_csrf=csrf%20value" });

    await expect(portalRequest("items?search=a%20b", { method: "POST", body: { label: "hello" }, idempotencyKey: "action-key" })).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("/api/v1/items?search=a%20b");
    expect(init).toMatchObject({ method: "POST", credentials: "include", cache: "no-store", body: '{"label":"hello"}' });
    expect(init?.headers).toMatchObject({ Accept: "application/json", "Content-Type": "application/json", "X-CSRF-Token": "csrf value", "Idempotency-Key": "action-key" });
  });

  it("omits empty optional query values while preserving explicit false and zero", () => {
    expect(queryString({ page: 0, unreadOnly: false, status: "", missing: undefined })).toBe("?page=0&unreadOnly=false");
  });

  it.each([400, 401, 403, 404, 409, 429, 500])("preserves HTTP status %s and backend message", async (status) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "Rejected by server" }), { status })));
    await expect(portalRequest("records")).rejects.toMatchObject({ status, message: "Rejected by server" });
  });

  it("normalizes network failure without making a real request", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    await expect(portalRequest("records")).rejects.toMatchObject({ status: 0, message: "CloudPilot is unavailable. Check your connection and try again." });
  });

  it("rejects malformed JSON from a successful response while permitting an empty response", async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => Promise.resolve(new Response("{broken", { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("document", { cookie: "" });
    await expect(portalRequest("records")).rejects.toThrow("invalid JSON");
    vi.stubGlobal("fetch", vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => Promise.resolve(new Response(null, { status: 204 }))));
    await expect(portalRequest("records", { method: "DELETE" })).resolves.toBeNull();
  });

  it("does not send a CSRF header for a read request", async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => Promise.resolve(new Response(JSON.stringify({ data: [] }), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("document", { cookie: "cloudpilot_csrf=csrf" });
    await portalRequest("records");
    expect(fetchMock.mock.calls[0]?.[1]?.headers).not.toHaveProperty("X-CSRF-Token");
  });
});
