import { portalRequest, queryString } from '../../../lib/api/client';

export type JsonRecord = Record<string, unknown>;
export type Page<T> = { data: T[]; pagination?: { page: number; pageSize: number; total: number; totalPages?: number } };
export type ProviderQuery = {
  organizationId: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
  status?: string;
  orderStatus?: string;
  vmState?: string;
  invoiceStatus?: string;
  customerId?: string;
  pricingVersionId?: string;
  vmTemplateId?: string;
  currency?: string;
  billingCycle?: string;
  minDiscountPercent?: string;
  maxDiscountPercent?: string;
};

export function normalizeReport<T>(value: T): T {
  if (Array.isArray(value)) return value.map(normalizeReport) as T;
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      // Preserve opaque audit metadata and dictionary keys. Adapt SQL field names only.
      const name = key.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());
      if (name !== '__proto__' && name !== 'constructor' && name !== 'prototype')
        result[name] = ['metadata','newData','oldData','invoiceStatusCounts'].includes(name) ? item : normalizeReport(item);
    }
    return result as T;
  }
  return value;
}
function report<T>(url: string): Promise<T> { return portalRequest<T>(url).then(normalizeReport); }
export const templateFields = ['name','description','cpuCores','ramGb','storageGb','storageType','operatingSystem','bandwidthMbps','region','availability','active','pricingVersionId','capacityPoolId'] as const;
export function templatePayload(form: JsonRecord, organizationId?: string): JsonRecord {
  const body: JsonRecord = {};
  for (const field of templateFields) if (form[field] !== undefined && form[field] !== null && (form[field] !== '' || field === 'description')) body[field] = form[field];
  if (organizationId) { body.organizationId = organizationId; body.slug = form.slug; }
  return body;
}
export function paymentLabel(row: JsonRecord): unknown { return row.paymentStatus ?? (row.paymentVerifiedAt ? 'verified' : 'not recorded'); }
export function pageNumber(value: unknown): number { const n = Number(value); return Number.isInteger(n) && n >= 1 && n <= 100 ? n : 1; }
export function pageCount(page: Page<JsonRecord> | null): number { return Math.min(100, Math.max(1, page?.pagination?.totalPages ?? Math.ceil((page?.pagination?.total ?? 0) / Math.max(1, page?.pagination?.pageSize ?? 25)))); }
export function uuidShape(value: string): boolean { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value); }
function qs(query: Record<string, unknown>): string {
  return queryString(query as Record<string, string | number | boolean | undefined | null>);
}

function path(base: string, query: Record<string, unknown>): string { return `${base}${qs(query)}`; }
function key(): string { return globalThis.crypto?.randomUUID?.() ?? `cp-${Date.now()}-${Math.random().toString(36).slice(2)}`; }

export const providerApi = {
  dashboard: (q: ProviderQuery) => report<JsonRecord>(path('provider/dashboard', q)),
  analyticsOverview: (q: ProviderQuery) => report<JsonRecord>(path('provider/analytics/overview', q)),
  analyticsRevenue: (q: ProviderQuery) => report<JsonRecord>(path('provider/analytics/revenue', q)),
  analyticsDeals: (q: ProviderQuery) => report<JsonRecord>(path('provider/analytics/deals', q)),
  analyticsDiscounts: (q: ProviderQuery) => report<JsonRecord>(path('provider/analytics/discounts', q)),
  analyticsVms: (q: ProviderQuery) => report<JsonRecord>(path('provider/analytics/vms', q)),
  analyticsBilling: (q: ProviderQuery) => report<JsonRecord>(path('provider/analytics/billing', q)),
  activity: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/activity', q)),
  customers: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/customers', q)),
  customer: (id: string, q: ProviderQuery) => report<JsonRecord>(path(`provider/customers/${id}`, q)),
  deals: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/deals', q)),
  deal: (id: string, q: ProviderQuery) => report<JsonRecord>(path(`provider/deals/${id}`, q)),
  overrideDeal: (id: string, q: ProviderQuery, body: { discountPercent: string; reason: string }) => portalRequest<JsonRecord>(path(`provider/deals/${id}/override`, q), { method: 'POST', body, idempotencyKey: key() }),
  pendingOffers: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/offers/pending-review', q)),
  approveOffer: (id: string, q: ProviderQuery, reason: string) => portalRequest<JsonRecord>(path(`provider/offers/${id}/approve`, q), { method: 'POST', body: { reason }, idempotencyKey: key() }),
  rejectOffer: (id: string, q: ProviderQuery, reason: string) => portalRequest<JsonRecord>(path(`provider/offers/${id}/reject`, q), { method: 'POST', body: { reason }, idempotencyKey: key() }),
  orders: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/orders', q)),
  provisioningByOrder: (orderId: string) => report<JsonRecord>(`provisioning/orders/${orderId}`),
  retryProvisioning: (orderId: string) => portalRequest<JsonRecord>('provisioning/jobs', { method: 'POST', body: { orderId } }),
  vms: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/vms', q)),
  vm: (id: string, q: ProviderQuery) => report<JsonRecord>(path(`provider/vms/${id}`, q)),
  invoices: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/invoices', q)),
  invoice: (id: string, q: ProviderQuery) => report<JsonRecord>(path(`provider/invoices/${id}`, q)),
  team: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/team', q)),
  upgradeRequests: (q: ProviderQuery & { upgradeStatus?: string }) => report<Page<JsonRecord>>(path('provider/upgrade-requests', q)),
  approveUpgrade: (id: string, _providerId?: string) => portalRequest<JsonRecord>(`upgrade-requests/${id}/approve`, { method: 'POST', body: {} }),
  rejectUpgrade: (id: string, reasonOrProviderId: string, legacyReason?: string) => portalRequest<JsonRecord>(`upgrade-requests/${id}/reject`, { method: 'POST', body: { reason: legacyReason ?? reasonOrProviderId } }),
  supportTickets: (q: (Partial<ProviderQuery> & { status?: string; priority?: string }) = {}) => report<JsonRecord[]>(path('support/tickets', { status: q.status, priority: q.priority })),
  supportTicket: (id: string, _q?: ProviderQuery) => report<{ ticket: JsonRecord; messages: JsonRecord[] }>(`support/tickets/${id}`),
  replySupportTicket: (id: string, messageOrQuery: string | ProviderQuery, _senderIdOrMessage?: string, legacyMessage?: string) => portalRequest<JsonRecord>(`support/tickets/${id}/messages`, { method: 'POST', body: { message: typeof messageOrQuery === 'string' ? messageOrQuery : (legacyMessage ?? '') } }),
  updateSupportTicketStatus: (id: string, statusOrQuery: string | ProviderQuery, _actorOrNotes?: string, legacyStatus?: string) => portalRequest<JsonRecord>(`support/tickets/${id}/status`, { method: 'PATCH', body: { status: typeof statusOrQuery === 'string' ? statusOrQuery : (legacyStatus ?? ''), ...(typeof statusOrQuery === 'string' && _actorOrNotes ? { resolutionNotes: _actorOrNotes } : {}) } }),
  assignSupportTicket: (id: string, assigneeOrQuery: string | ProviderQuery, _providerIdOrAssignee?: string, legacyAssignee?: string) => portalRequest<JsonRecord>(`support/tickets/${id}/assign`, { method: 'PATCH', body: { assignedTo: typeof assigneeOrQuery === 'string' ? assigneeOrQuery : (legacyAssignee ?? '') } }),
  pricingHistory: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/pricing/history', q)),
  pricingVersion: (id: string, q: ProviderQuery) => report<JsonRecord>(path(`provider/pricing/history/${id}`, q)),
  templates: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/vm-templates', q)),
  template: (id: string, q: ProviderQuery) => portalRequest<JsonRecord>(path(`provider/vm-templates/${id}`, q)),
  createTemplate: (body: JsonRecord) => portalRequest<JsonRecord>('provider/vm-templates', { method: 'POST', body }),
  updateTemplate: (id: string, q: ProviderQuery, body: JsonRecord) => portalRequest<JsonRecord>(path(`provider/vm-templates/${id}`, q), { method: 'PATCH', body }),
  templateState: (id: string, q: ProviderQuery, state: 'activate' | 'deactivate' | 'retire') => portalRequest<JsonRecord>(path(`provider/vm-templates/${id}/${state}`, q), { method: 'POST', body: {} }),
  capacityPools: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/capacity-pools', q)),
  capacityPool: (id: string, q: ProviderQuery) => report<JsonRecord>(path(`provider/capacity-pools/${id}`, q)),
  createCapacityPool: (body: JsonRecord) => portalRequest<JsonRecord>('provider/capacity-pools', { method: 'POST', body }),
  updateCapacityPool: (id: string, q: ProviderQuery, body: JsonRecord) => portalRequest<JsonRecord>(path(`provider/capacity-pools/${id}`, q), { method: 'PATCH', body }),
  pricingVersions: (q: ProviderQuery) => portalRequest<Page<JsonRecord>>(path('pricing/versions', q)),
  pricingVersionDetail: (id: string, q: ProviderQuery) => portalRequest<JsonRecord>(path(`pricing/versions/${id}`, q)),
  createPricingVersion: (body: JsonRecord) => portalRequest<JsonRecord>('pricing/versions', { method: 'POST', body }),
  updatePricingVersion: (id: string, q: ProviderQuery, body: JsonRecord) => portalRequest<JsonRecord>(path(`pricing/versions/${id}`, q), { method: 'PATCH', body }),
  pricingState: (id: string, q: ProviderQuery, state: 'activate' | 'retire') => portalRequest<JsonRecord>(path(`pricing/versions/${id}/${state}`, q), { method: 'POST', body: {} }),
  createPricingRule: (id: string, q: ProviderQuery, body: JsonRecord) => portalRequest<JsonRecord>(path(`pricing/versions/${id}/rules`, q), { method: 'POST', body }),
  updatePricingRule: (id: string, ruleId: string, q: ProviderQuery, body: JsonRecord) => portalRequest<JsonRecord>(path(`pricing/versions/${id}/rules/${ruleId}`, q), { method: 'PATCH', body }),
  deletePricingRule: (id: string, ruleId: string, q: ProviderQuery) => portalRequest<JsonRecord>(path(`pricing/versions/${id}/rules/${ruleId}`, q), { method: 'DELETE' }),
  negotiationPolicies: (q: ProviderQuery) => report<Page<JsonRecord>>(path('provider/negotiation-policies', q)),
  policy: (id: string, q: ProviderQuery) => portalRequest<JsonRecord>(path(`provider/negotiation-policies/${id}`, q)),
  createPolicy: (body: JsonRecord) => portalRequest<JsonRecord>('provider/negotiation-policies', { method: 'POST', body }),
  updatePolicy: (id: string, q: ProviderQuery, body: JsonRecord) => portalRequest<JsonRecord>(path(`provider/negotiation-policies/${id}`, q), { method: 'PATCH', body }),
  policyState: (id: string, q: ProviderQuery, state: 'activate' | 'deactivate') => portalRequest<JsonRecord>(path(`provider/negotiation-policies/${id}/${state}`, q), { method: 'POST', body: {} }),
  evaluatePolicy: (body: JsonRecord) => portalRequest<JsonRecord>('provider/negotiation-policies/evaluate', { method: 'POST', body }),
  notifications: (_userId?: string) => report<JsonRecord[]>('notifications'),
  supportReply: (id: string, message: string) => portalRequest<JsonRecord>(`support/tickets/${id}/messages`, { method: 'POST', body: { message } }),
  updateSupportStatus: (id: string, status: string) => portalRequest<JsonRecord>(`support/tickets/${id}/status`, { method: 'PATCH', body: { status } }),
  unreadNotifications: (_userId?: string) => portalRequest<{ unreadCount: number }>('notifications/unread-count'),
  markNotificationRead: (id: string, _userId?: string) => portalRequest<JsonRecord>(`notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: (_userId?: string) => portalRequest<JsonRecord>('notifications/read-all', { method: 'PATCH' }),
  profile: () => portalRequest<JsonRecord>('users/me'),
  updateProfile: (body: JsonRecord) => portalRequest<JsonRecord>('users/me', { method: 'PATCH', body }),
  logoutAll: () => portalRequest<JsonRecord>('auth/logout-all', { method: 'POST', body: {} }),
};

export function providerId(value: unknown): string { return typeof value === 'string' ? value : ''; }
export function providerNumber(value: unknown, fallback = 0): number { const number = Number(value); return Number.isFinite(number) ? number : fallback; }
export function providerText(value: unknown, fallback = '—'): string { return value === null || value === undefined || value === '' ? fallback : typeof value === 'object' ? fallback : String(value); }
export function providerMoney(value: unknown, currency = ''): string { return `${currency ? `${currency} ` : ''}${providerText(value)}`; }
export function providerDate(value: unknown): string { if (!value) return '—'; const date = new Date(String(value)); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date); }
