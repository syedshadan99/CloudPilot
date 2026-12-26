import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NotificationsController } from "../../dist/modules/notifications/notifications.controller.js";

describe("NotificationsController session identity binding", () => {
  function harness() {
    const calls = [];
    const service = {
      listForUser: async (...args) => { calls.push(["list", ...args]); return []; },
      getUnreadCount: async (...args) => { calls.push(["count", ...args]); return { unreadCount: 0 }; },
      markAsRead: async (...args) => { calls.push(["read", ...args]); return {}; },
      markAllAsRead: async (...args) => { calls.push(["readAll", ...args]); return { count: 0 }; },
    };
    return { controller: new NotificationsController(service), calls };
  }

  const principal = { userId: "session-user", sessionId: "session-id", email: "user@example.test", fullName: "User", role: "customer", status: "active" };

  it("scopes list and unread count to the authenticated principal", async () => {
    const { controller, calls } = harness();
    await controller.list(principal, { unreadOnly: "true", limit: 20 });
    await controller.unreadCount(principal);
    assert.deepEqual(calls, [["list", "session-user", true, 20], ["count", "session-user"]]);
  });

  it("scopes read mutations to the authenticated principal and exposes no create route", async () => {
    const { controller, calls } = harness();
    await controller.markAsRead("00000000-0000-4000-8000-000000000001", principal);
    await controller.markAllAsRead(principal);
    assert.deepEqual(calls, [
      ["read", "00000000-0000-4000-8000-000000000001", "session-user"],
      ["readAll", "session-user"],
    ]);
    assert.equal(controller.create, undefined);
  });
});
