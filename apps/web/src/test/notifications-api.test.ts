import { afterEach, describe, expect, it, vi } from "vitest";
import { portalApi } from "../lib/api/portal";

function respond(payload: unknown) {
  const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("document", { cookie: "cloudpilot_csrf=test-csrf" });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("session-scoped notification API", () => {
  it("lists notifications without sending a caller-selected recipient", async () => {
    const fetchMock = respond([{ id: "n-1", read_at: null }]);

    await expect(portalApi.notifications(true)).resolves.toMatchObject([{ id: "n-1", readAt: null }]);
    const [url] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("/api/v1/notifications?unreadOnly=true&limit=50");
  });

  it("marks one notification read without a user ID in path or body", async () => {
    const fetchMock = respond({ id: "n-1", read_at: "2026-12-25T00:00:00.000Z" });

    await portalApi.markNotificationRead("n-1");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("/api/v1/notifications/n-1/read");
    expect(init?.method).toBe("PATCH");
    expect(init?.body).toBeUndefined();
    expect(init?.headers).toMatchObject({ "X-CSRF-Token": "test-csrf" });
  });

  it("marks all notifications read with session-derived identity and CSRF", async () => {
    const fetchMock = respond({ count: 2 });

    await portalApi.markAllNotificationsRead();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("/api/v1/notifications/read-all");
    expect(init?.method).toBe("PATCH");
    expect(init?.body).toBeUndefined();
    expect(init?.headers).toMatchObject({ "X-CSRF-Token": "test-csrf" });
  });
});
