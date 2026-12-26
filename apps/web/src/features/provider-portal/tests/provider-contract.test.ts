import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeReport, pageCount, pageNumber, paymentLabel, providerApi, templatePayload, uuidShape } from '../api/provider';
import { numeric, seriesGroups } from '../ProviderCharts';
import {
  clearProviderOrganization,
  providerReducer,
  selectProviderOrganization,
  setProviderOrganizations,
  setUnreadNotifications,
  toggleThemeMode,
} from '../../../store/providerSlice';

afterEach(() => { vi.unstubAllGlobals(); });
describe('MP02.1 provider contract', () => {
  it('whitelists template mutations and leaves slug immutable on updates', () => {
    expect(templatePayload({ id:'readonly', slug:'demo', name:'Starter', cpuCores:2, createdAt:'y', pricing:{} })).toEqual({ name:'Starter',cpuCores:2 });
    expect(templatePayload({ slug:'demo',name:'Starter' }, 'org')).toEqual({ slug:'demo', name:'Starter',organizationId:'org' });
  });
  it('normalizes reporting keys without altering opaque metadata or status dictionary keys', () => {
    expect(normalizeReport({data:[{payment_status:'verified',provider_amount:'22.00',old_data:{snake_case:'preserve'}}]})).toEqual({data:[{paymentStatus:'verified',providerAmount:'22.00',oldData:{snake_case:'preserve'}}]});
    expect(normalizeReport({invoice_status_counts:{partially_paid:2}})).toEqual({invoiceStatusCounts:{partially_paid:2}});
  });
  it('does not mislabel pending or missing payment evidence', () => {
    expect(paymentLabel({paymentStatus:'pending',paymentVerifiedAt:'x'})).toBe('pending');
    expect(paymentLabel({paymentVerifiedAt:'x'})).toBe('verified');
    expect(paymentLabel({})).toBe('not recorded');
  });
  it('derives pagination and validates organization shape', () => {
    expect(pageCount({data:[],pagination:{page:1,pageSize:25,total:51}})).toBe(3);
    expect(pageNumber('0')).toBe(1);
    expect(uuidShape('10000000-0000-0000-0000-000000000001')).toBe(true);
    expect(uuidShape('wrong')).toBe(false);
  });
  it('groups financial chart values by currency and preserves missing values', () => {
    expect(numeric(null)).toBeNull(); expect(numeric('0')).toBe(0);
    expect(seriesGroups([{currency:'USD',period:'Jan',amount:'20'},{currency:'PKR',period:'Jan',amount:'5000'},{currency:'USD',period:'Feb',amount:null}],'amount','period')).toEqual([['USD',[{label:'Jan',value:20,raw:'20'}]],['PKR',[{label:'Jan',value:5000,raw:'5000'}]]]);
  });
  it('uses the organization-scoped report endpoint with cookies', async () => {
    const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({metrics:{activeVirtualMachines:1}}),{status:200}));vi.stubGlobal('fetch',fetchMock);
    await providerApi.dashboard({organizationId:'org'});
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/provider/dashboard?organizationId=org',expect.objectContaining({credentials:'include',method:'GET'}));
  });
  it('sends an authorized mutation with the CSRF header and permitted body', async () => {
    vi.stubGlobal('document',{cookie:'cloudpilot_csrf=test%20csrf'});const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({id:'a'}),{status:200}));vi.stubGlobal('fetch',fetchMock);
    await providerApi.updateTemplate('a',{organizationId:'org'},templatePayload({id:'a',name:'Name',slug:'read-only'}));
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/provider/vm-templates/a?organizationId=org',expect.objectContaining({method:'PATCH',body:'{"name":"Name"}',headers:expect.objectContaining({'X-CSRF-Token':'test csrf'})}));
  });
  it('reads the notification count using the actual response field', async () => {
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({unreadCount:3}),{status:200})));
    expect(await providerApi.unreadNotifications()).toEqual({unreadCount:3});
  });
  it('keeps audit activity organization-scoped', async () => {
    const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({data:[{event_type:'created'}]}),{status:200}));vi.stubGlobal('fetch',fetchMock);
    expect(await providerApi.activity({organizationId:'org'})).toEqual({data:[{eventType:'created'}]});
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/provider/activity?organizationId=org',expect.anything());
  });
  it('manages provider workspace, unread notifications, and theme in Redux store', () => {
    const orgs = [{ id: '10000000-0000-0000-0000-000000000001', name: 'Demo Org', memberRole: 'owner' }];
    let state = providerReducer(undefined, setProviderOrganizations(orgs));
    expect(state.organizations).toEqual(orgs);
    state = providerReducer(state, selectProviderOrganization(orgs[0].id));
    expect(state.organizationId).toBe(orgs[0].id);
    state = providerReducer(state, setUnreadNotifications(4));
    expect(state.unreadNotifications).toBe(4);
    state = providerReducer(state, toggleThemeMode());
    expect(state.theme).toBe('dark');
    state = providerReducer(state, clearProviderOrganization());
    expect(state.organizationId).toBe('');
  });
  it('calls newly added organization-scoped provider detail and team endpoints', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify([]), { status: 200 })));
    vi.stubGlobal('fetch', fetchMock);
    await providerApi.vm('vm-1', { organizationId: 'org-1' });
    await providerApi.invoice('inv-1', { organizationId: 'org-1' });
    await providerApi.team({ organizationId: 'org-1' });
    await providerApi.supportTickets({ organizationId: 'org-1', status: 'OPEN' });
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/v1/provider/vms/vm-1?organizationId=org-1', expect.objectContaining({ method: 'GET' }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/v1/provider/invoices/inv-1?organizationId=org-1', expect.objectContaining({ method: 'GET' }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/v1/provider/team?organizationId=org-1', expect.objectContaining({ method: 'GET' }));
    expect(fetchMock).toHaveBeenNthCalledWith(4, '/api/v1/support/tickets?status=OPEN', expect.objectContaining({ method: 'GET' }));
  });
  it('does not send provider actor identity or an arbitrary organization scope for support mutations', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ id: 'result' }), { status: 200 })));
    vi.stubGlobal('document', { cookie: 'cloudpilot_csrf=test-token' });
    vi.stubGlobal('fetch', fetchMock);
    await providerApi.replySupportTicket('ticket-1', { organizationId: 'org-1' }, 'provider-1', 'Reply');
    await providerApi.updateSupportTicketStatus('ticket-1', { organizationId: 'org-1' }, 'provider-1', 'RESOLVED');
    await providerApi.assignSupportTicket('ticket-1', { organizationId: 'org-1' }, 'provider-1', 'staff-1');
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/v1/support/tickets/ticket-1/messages',
      '/api/v1/support/tickets/ticket-1/status',
      '/api/v1/support/tickets/ticket-1/assign',
    ]);
    expect(fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init.body)))).toEqual([
      { message: 'Reply' },
      { status: 'RESOLVED' },
      { assignedTo: 'staff-1' },
    ]);
  });
});
