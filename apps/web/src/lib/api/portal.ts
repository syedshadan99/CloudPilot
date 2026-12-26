import { PortalContractError, portalRequest, queryString } from "./client";

export type Page<T> = { data: T[]; pagination: { page: number; pageSize: number; total: number } };
export type AccountProfile = {
  id: string; fullName: string; email: string; role: string; status: string;
  emailVerifiedAt: string | null; profile?: {
    organizationId?: string | null; companyName?: string | null; workloadType?: string | null;
    preferredCurrency?: string | null; billingEmail?: string | null; timezone?: string | null;
  } | null;
};
export type Onboarding = { currentStep: string; status: string; responses: Record<string, string | number>; completedAt: string | null; updatedAt: string; concurrencyToken: string };
export type Template = {
  id: string; providerOrganizationId?: string; providerName?: string; name: string; slug?: string;
  description?: string | null; cpuCores: number; ramGb: number; storageGb: number; storageType?: string;
  operatingSystem: string; bandwidthMbps?: number; region?: string; availability: string; eligibleForQuote?: boolean;
  pricing?: { pricingVersionId: string; currency: string; hourlyRate?: string | null; dailyRate?: string | null; monthlyRate?: string | null } | null;
};
export type Quote = Record<string, unknown>;
export type ChatSession = { id: string; title?: string | null; state?: string; created_at?: string; createdAt?: string; updated_at?: string; updatedAt?: string };
export type ChatMessage = { id: string; role: string; content: string; created_at?: string; createdAt?: string };
export type ChatDetail = { session: ChatSession; messages: ChatMessage[]; requirements: Record<string, unknown> | null };
export type Offer = Record<string, unknown> & { id: string; status?: string; currency?: string; finalPrice?: string; expiresAt?: string };
export type FormalNegotiationConfig = {
  templateId?: string;
  organizationId?: string;
  cpuCores?: number;
  ramGb?: number;
  storageGb?: number;
  storageType?: string;
  operatingSystem?: string;
  bandwidthMbps?: number;
  region?: string;
  billingCycle: "hourly" | "daily" | "monthly";
  rentalDurationDays: number;
};
export type NegotiationResult = { negotiationId: string; id?: string; state?: string; outcome: string; attempt: number; decision: Record<string, unknown>; offer: Offer | null; attempts?: unknown[] };
export type Order = Record<string, unknown> & { id: string; status?: string; orderNumber?: string };
export type Vm = Record<string, unknown> & { id: string; state?: string; hostname?: string; simulated_vm_id?: string };
export type Invoice = Record<string, unknown> & { id: string; invoiceNumber?: string; status?: string; currency?: string; total?: string; amountPaid?: string };
export type Notification = Record<string, unknown> & { id: string; title?: string; message?: string; readAt?: string | null; createdAt?: string };
export type Ticket = Record<string, unknown> & { id: string; subject?: string; status?: string; updatedAt?: string };
export type UsageRecord = Record<string, unknown>;
export type Payment = Record<string, unknown>;
export type UpgradeRequest = Record<string, unknown> & { id: string; status?: string };

const pageParams = (page: number, pageSize: number) => ({ page, pageSize });
const normalizeOffer = (value: Offer): Offer => {
  const pricing = value.pricing && typeof value.pricing === "object" ? value.pricing as Record<string, unknown> : {};
  return {
    ...value,
    basePrice: value.basePrice ?? pricing.basePrice,
    discountPercent: value.discountPercent ?? pricing.discountPercent,
    discountAmount: value.discountAmount ?? pricing.discountAmount,
    finalPrice: value.finalPrice ?? pricing.finalPrice as string | undefined,
    currency: value.currency ?? pricing.currency as string | undefined,
    vmConfiguration: value.vmConfiguration ?? value.configuration,
  };
};
const normalizeOrderResponse = (value: Record<string, unknown>): Order => {
  const order = value.order && typeof value.order === "object" ? value.order as Order : value as Order;
  const invoice = value.invoice && typeof value.invoice === "object" ? value.invoice as Record<string, unknown> : null;
  return { ...order, ...(invoice?.id ? { invoiceId: invoice.id } : {}) };
};
const responseRows = <T,>(value: unknown): T[] => {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object" && Array.isArray((value as { data?: unknown }).data)) return (value as { data: T[] }).data;
  throw new PortalContractError("CloudPilot returned an unexpected list response.");
};

export const portalApi = {
  account: () => portalRequest<AccountProfile>("users/me"),
  activity: (page = 1, pageSize = 25) => portalRequest<Page<Record<string, unknown>>>(`users/me/activity${queryString({ page, pageSize })}`),
  onboarding: () => portalRequest<Onboarding>("onboarding"),
  updateOnboarding: (body: Record<string, unknown>) => portalRequest<Onboarding>("onboarding", { method: "PATCH", body }),
  completeOnboarding: () => portalRequest<Onboarding>("onboarding/complete", { method: "POST", body: {} }),
  templates: (page = 1, pageSize = 24, filters: Record<string, string | number | boolean | undefined> = {}) => portalRequest<Page<Template>>(`vm-templates${queryString({ ...pageParams(page, pageSize), ...filters })}`),
  template: (id: string) => portalRequest<Template>(`vm-templates/${id}`),
  quote: (body: Record<string, unknown>) => portalRequest<Quote>("pricing/quotes", { method: "POST", body }),
  sessions: () => portalRequest<ChatSession[]>("chat/sessions"),
  createSession: (customerId: string, title?: string) => portalRequest<ChatSession>("chat/sessions", { method: "POST", body: { customerId, ...(title ? { title } : {}) } }),
  session: (id: string) => portalRequest<ChatDetail>(`chat/sessions/${id}`),
  message: (id: string, content: string) => portalRequest<{ userMessage: ChatMessage; assistantMessage: ChatMessage; requirements: Record<string, unknown> | null }>(`chat/sessions/${id}/messages`, { method: "POST", body: { content } }),
  requirements: (id: string) => portalRequest<Record<string, unknown> | null>(`chat/sessions/${id}/requirements`),
  updateRequirements: (id: string, body: Record<string, unknown>) => portalRequest<Record<string, unknown>>(`chat/sessions/${id}/requirements`, { method: "PUT", body }),
  startNegotiation: (chatSessionId: string, config: FormalNegotiationConfig, idempotencyKey: string = crypto.randomUUID()) => portalRequest<NegotiationResult>("negotiations", { method: "POST", body: { chatSessionId, ...config }, idempotencyKey }).then((result) => ({ ...result, offer: result.offer ? normalizeOffer(result.offer) : null })),
  counterNegotiation: (sessionId: string, body: { requestedDiscountPercent?: string; requestedPrice?: string; reason?: string }, idempotencyKey: string = crypto.randomUUID()) => portalRequest<NegotiationResult>(`negotiations/${sessionId}/counter`, { method: "POST", body, idempotencyKey }).then((result) => ({ ...result, offer: result.offer ? normalizeOffer(result.offer) : null })),
  negotiation: (sessionId: string) => portalRequest<NegotiationResult>(`negotiations/${sessionId}`).then((result) => ({ ...result, offer: result.offer ? normalizeOffer(result.offer) : null })),
  offers: (page = 1, pageSize = 25, status?: string) => portalRequest<Page<Offer>>(`offers${queryString({ ...pageParams(page, pageSize), status })}`).then((result) => ({ ...result, data: result.data.map(normalizeOffer) })),
  offer: (id: string) => portalRequest<Offer>(`offers/${id}`).then(normalizeOffer),
  offerEvents: (id: string) => portalRequest<unknown>(`offers/${id}/events`).then((result) => responseRows<Record<string, unknown>>(result)),
  declineOffer: (id: string, reason?: string) => portalRequest<Offer>(`offers/${id}/decline`, { method: "POST", body: reason ? { reason } : {}, idempotencyKey: crypto.randomUUID() }),
  confirmOffer: (id: string, idempotencyKey: string = crypto.randomUUID()) => portalRequest<{ order: Order; invoice: Invoice }>(`offers/${id}/confirm`, { method: "POST", body: {}, idempotencyKey }),
  orders: (page = 1, pageSize = 25) => portalRequest<Page<Order>>(`orders${queryString(pageParams(page, pageSize))}`),
  order: (id: string) => portalRequest<Record<string, unknown>>(`orders/${id}`).then(normalizeOrderResponse),
  orderEvents: (id: string) => portalRequest<unknown>(`orders/${id}/events`).then((result) => responseRows<Record<string, unknown>>(result)),
  orderProvisioning: (id: string) => portalRequest<{ orderId: string; provisioning: Record<string, unknown> | null; attempts: Record<string, unknown>[] }>(`orders/${id}/provisioning`),
  vms: () => portalRequest<Vm[]>("vms"),
  vm: (id: string) => portalRequest<{ vm: Vm; events: Record<string, unknown>[] }>(`vms/${id}`),
  vmAction: (id: string, action: "start" | "stop" | "restart" | "terminate") => portalRequest<Vm>(`vms/${id}/${action}`, { method: "POST", body: {} }),
  usage: (id: string, limit = 48) => portalRequest<UsageRecord[]>(`vms/${id}/usage${queryString({ limit })}`),
  events: (id: string) => portalRequest<Record<string, unknown>[]>(`vms/${id}/events`),
  billingSummary: () => portalRequest<Record<string, unknown>>("billing/summary"),
  charges: (page = 1, pageSize = 25) => portalRequest<Page<Record<string, unknown>>>(`billing/charges${queryString(pageParams(page, pageSize))}`),
  billingUsage: (page = 1, pageSize = 25) => portalRequest<Page<Record<string, unknown>>>(`billing/usage${queryString(pageParams(page, pageSize))}`),
  invoices: (page = 1, pageSize = 25, status?: string) => portalRequest<Page<Invoice>>(`invoices${queryString({ ...pageParams(page, pageSize), status })}`),
  invoice: (id: string) => portalRequest<Invoice>(`invoices/${id}`),
  invoicePayments: (id: string) => portalRequest<{ data: Payment[] }>(`invoices/${id}/payments`),
  simulatedPayment: (body: { invoiceId: string; amount: string; currency: string }, idempotencyKey: string = crypto.randomUUID()) => portalRequest<Payment>("payments/simulated", { method: "POST", body, idempotencyKey }),
  payments: (page = 1, pageSize = 25) => portalRequest<Page<Payment>>(`payments${queryString(pageParams(page, pageSize))}`),
  upgradeRequests: (vmId: string) => portalRequest<UpgradeRequest[]>(`vms/${vmId}/upgrade-requests`),
  createUpgrade: (vmId: string, body: { cpuCores: number; ramGb: number; storageGb: number }) => portalRequest<UpgradeRequest>(`vms/${vmId}/upgrade-requests`, { method: "POST", body }),
  upgrade: (id: string) => portalRequest<UpgradeRequest>(`upgrade-requests/${id}`),
  confirmUpgrade: (id: string) => portalRequest<UpgradeRequest>(`upgrade-requests/${id}/confirm`, { method: "POST", body: {} }),
  notifications: (unreadOnly = false) => portalRequest<Notification[]>(`notifications${queryString({ unreadOnly, limit: 50 })}`).then((items) => items.map((item) => ({ ...item, readAt: item.readAt ?? (item.read_at as string | null | undefined) }))),
  unreadCount: () => portalRequest<{ unreadCount?: number; count?: number }>("notifications/unread-count"),
  markNotificationRead: (id: string) => portalRequest<Notification>(`notifications/${id}/read`, { method: "PATCH" }),
  markAllNotificationsRead: () => portalRequest<Record<string, unknown>>("notifications/read-all", { method: "PATCH" }),
  tickets: () => portalRequest<Ticket[]>("support/tickets"),
  ticket: (id: string) => portalRequest<{ ticket: Ticket; messages: Record<string, unknown>[] }>(`support/tickets/${id}`),
  createTicket: (body: { subject: string; description: string; priority?: string; relatedOrderId?: string }) => portalRequest<Ticket>("support/tickets", { method: "POST", body }),
  ticketMessage: (id: string, message: string) => portalRequest<Record<string, unknown>>(`support/tickets/${id}/messages`, { method: "POST", body: { message } }),
  closeTicket: (id: string) => portalRequest<Ticket>(`support/tickets/${id}/status`, { method: "PATCH", body: { status: "CLOSED" } }),
};
