// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProvisioningPage, UsagePage } from "../features/customer-portal/pages/OperationsPages";
import { ActivityPage, DeactivatePage, NewTicketPage, SupportPage } from "../features/customer-portal/pages/AccountPages";
import { CatalogPage, TemplateDetailPage } from "../features/customer-portal/pages/CatalogPages";

const { api } = vi.hoisted(() => ({
  api: {
    vms: vi.fn(),
    usage: vi.fn(),
    orderProvisioning: vi.fn(),
    unreadCount: vi.fn(),
    activity: vi.fn(),
    templates: vi.fn(),
    template: vi.fn(),
    quote: vi.fn(),
    tickets: vi.fn(),
    ticket: vi.fn(),
    createTicket: vi.fn(),
    ticketMessage: vi.fn(),
    closeTicket: vi.fn(),
    orders: vi.fn(),
  },
}));

vi.mock("../lib/api/portal", () => ({ portalApi: api }));
vi.mock("../features/auth/context/AuthProvider", () => ({
  useAuth: () => ({ account: { id: "customer-a", role: "customer" } }),
}));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  }));
  vi.clearAllMocks();
  api.vms.mockResolvedValue([
    { id: "vm-a", hostname: "alpha" },
    { id: "vm-b", hostname: "beta" },
  ]);
  api.usage.mockImplementation(async (id: string) => [{ id: `${id}-sample`, cpu_percent: id === "vm-a" ? 11 : 29 }]);
  api.orderProvisioning.mockResolvedValue({ orderId: "order-a", provisioning: null, attempts: [] });
  api.unreadCount.mockResolvedValue({ unreadCount: 0 });
  api.activity.mockResolvedValue({ data: [], pagination: { page: 1, pageSize: 25, total: 0 } });
  api.templates.mockResolvedValue({ data: [], pagination: { page: 1, pageSize: 100, total: 0 } });
  api.template.mockResolvedValue({ id: "c4bd5df5-c9c3-4b3b-9295-d14d12032f00", name: "Ubuntu Starter", cpuCores: 2, ramGb: 4, storageGb: 50, operatingSystem: "Ubuntu 24.04 LTS", availability: "available" });
  api.tickets.mockResolvedValue([]);
  api.ticket.mockResolvedValue({ ticket: { id: "ticket-a", subject: "Support request", status: "OPEN" }, messages: [] });
  api.createTicket.mockResolvedValue({ id: "ticket-a", subject: "Support request", status: "OPEN" });
  api.orders.mockResolvedValue({ data: [], pagination: { page: 1, pageSize: 25, total: 0 } });
});

describe("customer screen behavior", () => {
  it("C03 to C04 carries the server template UUID into the detail request", async () => {
    const user = userEvent.setup();
    const templateId = "c4bd5df5-c9c3-4b3b-9295-d14d12032f00";
    api.templates.mockResolvedValue({
      data: [{ id: templateId, providerOrganizationId: "44fd47e3-7dfb-49c9-8da0-3f3f0ef4ef02", providerName: "Example Cloud", name: "Ubuntu Starter", cpuCores: 2, ramGb: 4, storageGb: 50, operatingSystem: "Ubuntu 24.04 LTS", bandwidthMbps: 1000, storageType: "ssd", region: "us-east-1", availability: "available", eligibleForQuote: true }],
      pagination: { page: 1, pageSize: 100, total: 1 },
    });
    render(<MemoryRouter initialEntries={["/app/catalog"]}><Routes>
      <Route path="/app/catalog" element={<CatalogPage />} />
      <Route path="/app/catalog/custom" element={<TemplateDetailPage custom />} />
      <Route path="/app/catalog/:templateId" element={<TemplateDetailPage />} />
    </Routes></MemoryRouter>);

    await user.click(await screen.findByRole("button", { name: "View configuration" }));
    expect(await screen.findByRole("heading", { name: "Configure Ubuntu Starter" })).not.toBeNull();
    expect(api.template).toHaveBeenCalledWith(templateId);
  });

  it("C04 custom route never treats the literal custom segment as a template UUID", async () => {
    render(<MemoryRouter initialEntries={["/app/catalog/custom"]}><Routes>
      <Route path="/app/catalog/custom" element={<TemplateDetailPage custom />} />
      <Route path="/app/catalog/:templateId" element={<TemplateDetailPage />} />
    </Routes></MemoryRouter>);

    expect(await screen.findByText(/No eligible public provider pricing context is available/i)).not.toBeNull();
    expect(api.template).not.toHaveBeenCalled();
    expect(api.templates).toHaveBeenCalled();
  });

  it("C04 rejects malformed deep links before making the UUID-only detail request", async () => {
    render(<MemoryRouter initialEntries={["/app/catalog/not-a-uuid"]}><Routes>
      <Route path="/app/catalog/:templateId" element={<TemplateDetailPage />} />
    </Routes></MemoryRouter>);

    expect(await screen.findByText("Choose a valid VM template from the catalog.")).not.toBeNull();
    expect(api.template).not.toHaveBeenCalled();
  });

  it("C14 changes the route and loads the selected VM's persisted usage", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/app/usage"]}>
        <Routes>
          <Route path="/app/usage" element={<UsagePage />} />
          <Route path="/app/vms/:vmId/usage" element={<UsagePage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText("11");
    await user.selectOptions(screen.getByLabelText("VM scope"), "vm-b");

    await waitFor(() => expect(api.usage).toHaveBeenLastCalledWith("vm-b"));
    expect(await screen.findByText("29")).not.toBeNull();
    expect(screen.queryByText("11")).toBeNull();
  });

  it("C10 displays the persisted no-job state instead of synthetic progress", async () => {
    render(
      <MemoryRouter initialEntries={["/app/orders/order-a/provisioning"]}>
        <Routes><Route path="/app/orders/:orderId/provisioning" element={<ProvisioningPage />} /></Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("No provisioning job is recorded yet")).not.toBeNull();
    expect(api.orderProvisioning).toHaveBeenCalledWith("order-a");
    expect(screen.queryByText(/queued|complete|ready/i)).toBeNull();
  });

  it("C24 states deactivation is unavailable and offers a support path", () => {
    render(<MemoryRouter><DeactivatePage /></MemoryRouter>);

    expect(screen.getByText("Capability unavailable")).not.toBeNull();
    expect(screen.getByText(/will not imply that a destructive action succeeded/i)).not.toBeNull();
    expect(screen.getByRole("link", { name: "Contact support" }).getAttribute("href")).toBe("/app/support/new");
  });

  it("C25 routes payment activity to the existing invoice screen", async () => {
    api.activity.mockResolvedValue({
      data: [{ id: "event-payment", entityType: "payment", entityId: "payment-a", label: "Simulated payment verified", createdAt: "2026-01-01T00:00:00.000Z" }],
      pagination: { page: 1, pageSize: 25, total: 1 },
    });
    render(<MemoryRouter><ActivityPage /></MemoryRouter>);

    expect(await screen.findByText("Simulated payment verified")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Open" }).getAttribute("href")).toBe("/app/invoices");
  });

  it("C21 displays the persisted empty-ticket state for an authorized empty list", async () => {
    render(<MemoryRouter initialEntries={["/app/support"]}><Routes>
      <Route path="/app/support" element={<SupportPage />} />
      <Route path="/app/support/:ticketId" element={<SupportPage />} />
    </Routes></MemoryRouter>);

    expect(await screen.findByText("No support tickets")).not.toBeNull();
    expect(api.tickets).toHaveBeenCalledTimes(1);
  });

  it("C21 creates a ticket from the form and opens the returned persisted ticket", async () => {
    const user = userEvent.setup({ delay: 1 });
    render(<MemoryRouter initialEntries={["/app/support/new"]}><Routes>
      <Route path="/app/support/new" element={<NewTicketPage />} />
      <Route path="/app/support/:ticketId" element={<SupportPage />} />
    </Routes></MemoryRouter>);

    await waitFor(() => expect(api.orders).toHaveBeenCalledTimes(1));
    const subjectInput = screen.getByLabelText("Subject") as HTMLInputElement;
    await user.type(subjectInput, "Cannot reach VM");
    expect(subjectInput.value).toBe("Cannot reach VM");
    await user.type(screen.getByLabelText("Description"), "The VM console is unavailable.");
    await user.click(screen.getByRole("button", { name: "Submit ticket" }));
    expect(await screen.findByRole("heading", { name: "Support request" })).not.toBeNull();
    expect(api.createTicket).toHaveBeenCalledWith({ subject: "Cannot reach VM", description: "The VM console is unavailable.", priority: "MEDIUM" });
    expect(api.ticket).toHaveBeenCalledWith("ticket-a");
  });
});
