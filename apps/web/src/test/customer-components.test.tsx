// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProvisioningPage, UsagePage } from "../features/customer-portal/pages/OperationsPages";
import { ActivityPage, DeactivatePage } from "../features/customer-portal/pages/AccountPages";

const { api } = vi.hoisted(() => ({
  api: {
    vms: vi.fn(),
    usage: vi.fn(),
    orderProvisioning: vi.fn(),
    unreadCount: vi.fn(),
    activity: vi.fn(),
  },
}));

vi.mock("../lib/api/portal", () => ({ portalApi: api }));
vi.mock("../features/auth/context/AuthProvider", () => ({
  useAuth: () => ({ account: { id: "customer-a", role: "customer" } }),
}));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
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
});

describe("customer screen behavior", () => {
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
});
