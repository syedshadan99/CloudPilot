/**
 * CP-15 unit tests — Notifications, support tickets, and immutable audit logging.
 * Uses Node.js built-in test runner (node --test).
 *
 * Run from repo root:
 *   node --test apps/api/test/unit/notifications-support-audit.test.js
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NotificationsService } from "../../dist/modules/notifications/notifications.service.js";
import { SupportService } from "../../dist/modules/support/support.service.js";
import { SupportRepository } from "../../dist/modules/support/support.repository.js";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { TicketStatus, TicketPriority, CreateTicketDto, AddTicketMessageDto, UpdateTicketStatusDto, AssignTicketDto, SupportTicketQueryDto } from "../../dist/modules/support/dto/support-ticket.dto.js";
import { AuditService } from "../../dist/modules/audit/audit.service.js";
import { AuditRepository } from "../../dist/modules/audit/audit.repository.js";

// ── 1. Notifications — Visibility and Ownership ──────────────────────────────

describe("NotificationsService — Ownership and Scoped Visibility", () => {
  function createMockNotificationsRepo() {
    const notifications = [];

    return {
      notifications,
      create: async (params) => {
        const item = {
          id: "notif-" + (notifications.length + 1),
          user_id: params.userId,
          role: params.role || "CUSTOMER",
          type: params.type,
          title: params.title,
          message: params.message,
          read_at: null,
          metadata: params.metadata || null,
          created_at: new Date(),
        };
        notifications.push(item);
        return { ...item };
      },
      findById: async (id) => notifications.find((n) => n.id === id) || null,
      listByUser: async (userId, unreadOnly) =>
        notifications.filter(
          (n) => n.user_id === userId && (!unreadOnly || n.read_at === null),
        ),
      markAsRead: async (id, userId) => {
        const item = notifications.find(
          (n) => n.id === id && n.user_id === userId,
        );
        if (item && !item.read_at) {
          item.read_at = new Date();
          return { ...item };
        }
        return item;
      },
      markAllAsRead: async (userId) => {
        let count = 0;
        for (const item of notifications) {
          if (item.user_id === userId && !item.read_at) {
            item.read_at = new Date();
            count++;
          }
        }
        return count;
      },
      countUnread: async (userId) =>
        notifications.filter((n) => n.user_id === userId && !n.read_at).length,
    };
  }

  it("creates and retrieves notifications scoped to intended user only", async () => {
    const repo = createMockNotificationsRepo();
    const service = new NotificationsService(repo);

    await service.createNotification({
      userId: "cust-1",
      type: "VM_READY",
      title: "Your VM is ready",
      message: "VM sim-vm-123 is now online.",
    });

    await service.createNotification({
      userId: "cust-2",
      type: "INVOICE_GENERATED",
      title: "New invoice",
      message: "Invoice INV-001 issued.",
    });

    const cust1List = await service.listForUser("cust-1");
    assert.equal(cust1List.length, 1);
    assert.equal(cust1List[0].title, "Your VM is ready");

    const cust2List = await service.listForUser("cust-2");
    assert.equal(cust2List.length, 1);
    assert.equal(cust2List[0].title, "New invoice");
  });

  it("marks notifications as read idempotently for the owner", async () => {
    const repo = createMockNotificationsRepo();
    const service = new NotificationsService(repo);

    const n = await service.createNotification({
      userId: "cust-1",
      type: "OFFER_READY",
      title: "Offer ready",
      message: "Special starter plan available",
    });

    assert.equal(n.read_at, null);

    const read = await service.markAsRead(n.id, "cust-1");
    assert.ok(read.read_at);

    // Repeated call is idempotent
    const repeat = await service.markAsRead(n.id, "cust-1");
    assert.ok(repeat.read_at);
  });

  it("rejects marking another user's notification as read (IDOR guard)", async () => {
    const repo = createMockNotificationsRepo();
    const service = new NotificationsService(repo);

    const n = await service.createNotification({
      userId: "cust-owner",
      type: "ALERT",
      title: "Private notification",
      message: "Only cust-owner should see this.",
    });

    await assert.rejects(
      () => service.markAsRead(n.id, "attacker-cust"),
      /You cannot access another user's notifications/,
    );
  });

  it("tracks unread count accurately", async () => {
    const repo = createMockNotificationsRepo();
    const service = new NotificationsService(repo);

    await service.createNotification({
      userId: "cust-counts",
      type: "N1",
      title: "1",
      message: "1",
    });
    await service.createNotification({
      userId: "cust-counts",
      type: "N2",
      title: "2",
      message: "2",
    });

    const unread = await service.getUnreadCount("cust-counts");
    assert.equal(unread.unreadCount, 2);

    await service.markAllAsRead("cust-counts");
    const after = await service.getUnreadCount("cust-counts");
    assert.equal(after.unreadCount, 0);
  });
});

// ── 2. Support Tickets — Ownership & Access Controls ─────────────────────────

describe("SupportService — session-bound identity and safe contracts", () => {
  const customer = { userId: "customer-a", sessionId: "session-a", email: "a@example.test", fullName: "Customer A", role: "customer", status: "active" };
  const providerAdmin = { userId: "provider-a", sessionId: "session-p", email: "p@example.test", fullName: "Provider A", role: "provider_admin", status: "active" };
  function createMockSupportRepo() {
    const calls = [];
    const ticket = { id: "ticket-a", customer_id: customer.userId, subject: "Help", description: "Issue details", priority: TicketPriority.MEDIUM, status: TicketStatus.OPEN, assigned_to: null, resolution_notes: null, created_at: new Date(), updated_at: new Date() };
    return {
      calls,
      createTicket: async (customerId, input) => { calls.push(["create", customerId, input]); return { ...ticket, customer_id: customerId, subject: input.subject, description: input.description, priority: input.priority ?? TicketPriority.MEDIUM }; },
      listByCustomer: async (userId) => { calls.push(["list-customer", userId]); return [{ ...ticket, customer_id: userId }]; },
      listForProvider: async (user, filters) => { calls.push(["list-provider", user, filters]); return []; },
      getThread: async (id, user) => { calls.push(["thread", id, user]); return { ticket, messages: [] }; },
      addMessage: async (id, user, message) => { calls.push(["reply", id, user, message]); return { id: "message-a", ticket_id: id, sender_id: user.userId, sender_role: user.role === "customer" ? "CUSTOMER" : "PROVIDER", visibility: "customer", message, created_at: new Date() }; },
      updateStatus: async (id, user, status) => { calls.push(["status", id, user, status]); return { ...ticket, status }; },
      assignTicket: async (id, user, assignedTo) => { calls.push(["assign", id, user, assignedTo]); return { ...ticket, assigned_to: assignedTo }; },
    };
  }

  it("binds creation and listing to the authenticated principal and returns the UI contract", async () => {
    const repo = createMockSupportRepo(); const service = new SupportService(repo);
    const created = await service.createTicket(customer, { subject: "Help", description: "Issue details", priority: TicketPriority.HIGH });
    assert.equal(repo.calls[0][1], customer.userId);
    assert.equal(created.status, TicketStatus.OPEN);
    assert.equal(created.subject, "Help");
    assert.equal("customerId" in created, false);
    const listed = await service.listTickets(customer);
    assert.equal(repo.calls[1][1], customer.userId);
    assert.equal(listed[0].id, "ticket-a");
  });

  it("uses authenticated role and identity for replies, status changes and provider actions", async () => {
    const repo = createMockSupportRepo(); const service = new SupportService(repo);
    await service.addMessage(customer, "ticket-a", { message: "Still need help" });
    await service.updateStatus(customer, "ticket-a", { status: TicketStatus.CLOSED });
    await service.listTickets(providerAdmin);
    await service.assignTicket(providerAdmin, "ticket-a", { assignedTo: "provider-a" });
    assert.equal(repo.calls[0][2], customer);
    assert.equal(repo.calls[0][3], "Still need help");
    assert.equal(repo.calls[1][2], customer);
    assert.equal(repo.calls[2][1], providerAdmin);
    assert.equal(repo.calls[3][2], providerAdmin);
  });

  it("rejects caller-controlled identity and role fields under strict DTO validation", async () => {
    const cases = [
      [CreateTicketDto, { subject: "x", description: "y", customerId: "customer-b" }],
      [AddTicketMessageDto, { message: "reply", senderId: "customer-b", senderRole: "PROVIDER" }],
      [UpdateTicketStatusDto, { status: TicketStatus.CLOSED, actorId: "customer-b", actorRole: "PROVIDER" }],
      [AssignTicketDto, { assignedTo: "00000000-0000-4000-8000-000000000001", providerId: "attacker" }],
      [SupportTicketQueryDto, { actorId: "customer-b", role: "PROVIDER" }],
    ];
    for (const [Dto, body] of cases) {
      const errors = await validate(plainToInstance(Dto, body), { whitelist: true, forbidNonWhitelisted: true });
      assert.ok(errors.length > 0, `Expected strict validation to reject ${Dto.name} spoof fields`);
    }
  });

  it("rejects blank and oversized ticket content through DTO constraints", async () => {
    const blank = await validate(plainToInstance(CreateTicketDto, { subject: "   ", description: "  " }));
    const oversized = await validate(plainToInstance(CreateTicketDto, { subject: "x".repeat(201), description: "x" }));
    assert.ok(blank.length > 0);
    assert.ok(oversized.length > 0);
  });
});
describe("SupportRepository — schema-compatible ticket projection", () => {
  it("lists customer tickets without selecting a nonexistent support_tickets resolution_notes column", async () => {
    let listSql = "";
    const repo = new SupportRepository({
      query: async (sql) => { listSql = sql; return { rows: [], rowCount: 0 }; },
    });

    assert.deepEqual(await repo.listByCustomer("customer-a"), []);
    assert.match(listSql, /FROM support_messages sm/);
    assert.doesNotMatch(listSql, /t\.resolution_notes/);
  });

  it("persists provider resolution notes as private support messages in the status transaction", async () => {
    const statements = [];
    const ticket = {
      id: "ticket-a", customer_id: "customer-a", subject: "Help", description: "Issue",
      priority: "normal", status: "open", assigned_to: "provider-a", resolution_notes: null,
      created_at: new Date(), updated_at: new Date(), related_order_id: null,
      related_vm_id: null, related_invoice_id: null, provider_organization_id: "organization-a",
    };
    const client = {
      query: async (sql, values = []) => {
        statements.push([sql, values]);
        if (sql.includes("FROM support_tickets t")) return { rows: [ticket], rowCount: 1 };
        if (sql.includes("FROM organization_members")) return { rows: [{}], rowCount: 1 };
        if (sql.startsWith("UPDATE support_tickets")) return { rows: [{ ...ticket, status: "resolved" }], rowCount: 1 };
        return { rows: [], rowCount: 1 };
      },
    };
    const repo = new SupportRepository({ transaction: async (work) => work(client) });

    const updated = await repo.updateStatus(
      "ticket-a",
      { userId: "provider-a", role: "provider_admin" },
      TicketStatus.RESOLVED,
      "Customer issue resolved",
    );

    const noteInsert = statements.find(([sql]) => sql.includes("INSERT INTO support_messages"));
    assert.ok(noteInsert);
    assert.match(noteInsert[0], /'internal'/);
    assert.equal(noteInsert[1][1], "provider-a");
    assert.equal(noteInsert[1][2], "Customer issue resolved");
    assert.equal(updated.resolution_notes, "Customer issue resolved");
    assert.ok(statements.every(([sql]) => !/SET status = \$2, resolution_notes\b/.test(sql)));
  });
});

describe("AuditService & Repository — Immutability and Scoped Visibility", () => {
  function createMockAuditRepo() {
    const logs = [];

    return {
      logs,
      append: async (params) => {
        const item = {
          id: "audit-" + (logs.length + 1),
          actor_id: params.actorId,
          actor_role: params.actorRole || "CUSTOMER",
          action: params.action,
          entity_type: params.entityType,
          entity_id: params.entityId,
          old_data: params.oldData || null,
          new_data: params.newData || null,
          ip_address: params.ipAddress || null,
          metadata: params.metadata || null,
          created_at: new Date(),
        };
        logs.push(item);
        return { ...item };
      },
      findById: async (id) => logs.find((l) => l.id === id) || null,
      listByActor: async (actorId, limit = 50) =>
        logs.filter((l) => l.actor_id === actorId).slice(0, limit),
      listByEntity: async (entityType, entityId, limit = 50) =>
        logs
          .filter((l) => l.entity_type === entityType && l.entity_id === entityId)
          .slice(0, limit),
      listAll: async (filters, limit = 50) =>
        logs
          .filter(
            (l) =>
              (!filters?.actorId || l.actor_id === filters.actorId) &&
              (!filters?.entityType || l.entity_type === filters.entityType) &&
              (!filters?.action || l.action === filters.action),
          )
          .slice(0, limit),
    };
  }

  it("verifies repository provides NO update or delete methods (immutability contract)", () => {
    const auditRepoPrototype = AuditRepository.prototype;

    assert.equal(typeof auditRepoPrototype.append, "function");
    assert.equal(typeof auditRepoPrototype.findById, "function");
    assert.equal(typeof auditRepoPrototype.listByActor, "function");
    assert.equal(typeof auditRepoPrototype.listByEntity, "function");
    assert.equal(typeof auditRepoPrototype.listAll, "function");

    // Immutability checks: no mutation methods exist on repository
    assert.equal(typeof auditRepoPrototype["update"], "undefined");
    assert.equal(typeof auditRepoPrototype["delete"], "undefined");
    assert.equal(typeof auditRepoPrototype["remove"], "undefined");
    assert.equal(typeof auditRepoPrototype["updateById"], "undefined");
    assert.equal(typeof auditRepoPrototype["deleteById"], "undefined");
  });

  it("appends immutable audit logs for VM and business operations", async () => {
    const repo = createMockAuditRepo();
    const service = new AuditService(repo);

    const entry = await service.append({
      actorId: "cust-1",
      actorRole: "CUSTOMER",
      action: "VM_START",
      entityType: "VIRTUAL_MACHINE",
      entityId: "vm-456",
      oldData: { state: "STOPPED" },
      newData: { state: "RUNNING" },
      ipAddress: "192.168.1.100",
    });

    assert.equal(entry.action, "VM_START");
    assert.equal(entry.entity_id, "vm-456");
    assert.equal(entry.actor_id, "cust-1");
    assert.equal(repo.logs.length, 1);
  });

  it("restricts customer queries strictly to their own audit logs", async () => {
    const repo = createMockAuditRepo();
    const service = new AuditService(repo);

    await service.append({
      actorId: "cust-alice",
      action: "VM_RESIZE_REQUESTED",
      entityType: "UPGRADE_REQUEST",
      entityId: "req-1",
    });

    await service.append({
      actorId: "cust-bob",
      action: "OFFER_ACCEPTED",
      entityType: "OFFER",
      entityId: "off-99",
    });

    // Alice queries logs as customer
    const aliceLogs = await service.queryLogs({
      actorId: "cust-alice",
      role: "CUSTOMER",
    });
    assert.equal(aliceLogs.length, 1);
    assert.equal(aliceLogs[0].action, "VM_RESIZE_REQUESTED");

    // Bob queries logs as customer
    const bobLogs = await service.queryLogs({
      actorId: "cust-bob",
      role: "CUSTOMER",
    });
    assert.equal(bobLogs.length, 1);
    assert.equal(bobLogs[0].action, "OFFER_ACCEPTED");
  });

  it("allows provider to query global audit logs across all entities and actors", async () => {
    const repo = createMockAuditRepo();
    const service = new AuditService(repo);

    await service.append({
      actorId: "cust-alice",
      action: "VM_START",
      entityType: "VIRTUAL_MACHINE",
      entityId: "vm-1",
    });

    await service.append({
      actorId: "cust-bob",
      action: "VM_STOP",
      entityType: "VIRTUAL_MACHINE",
      entityId: "vm-2",
    });

    const providerLogs = await service.queryLogs({
      actorId: "ALL",
      role: "PROVIDER",
    });
    assert.equal(providerLogs.length, 2);
  });
});
