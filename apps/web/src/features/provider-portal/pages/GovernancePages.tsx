import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch } from '../../../store';
import { setUnreadNotifications } from '../../../store/providerSlice';
import { ProviderButton, ProviderPage, ProviderPanel, ProviderState, ProviderStatus, ScopeRequired, asArray, asRecord, providerDate, providerText, useProviderScope } from '../ProviderShell';
import { providerApi, pageCount, type JsonRecord, type Page } from '../api/provider';
import { useAuth } from '../../auth/context/AuthProvider';

export function ProviderSupportPage() { return <ScopeRequired><SupportContent /></ScopeRequired>; }
function SupportContent() {
  const scope = useProviderScope()!; const { account } = useAuth(); const { id } = useParams(); const navigate = useNavigate();
  const [tickets, setTickets] = useState<JsonRecord[]>([]);
  const [team, setTeam] = useState<JsonRecord[]>([]);
  const [detail, setDetail] = useState<{ ticket: JsonRecord; messages: JsonRecord[] } | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [reply, setReply] = useState(''); const [nextStatus, setNextStatus] = useState(''); const [assignee, setAssignee] = useState('');
  const [revision, reload] = useState(0);

  useEffect(() => {
    let live = true; setLoading(true); setError('');
    void Promise.all([
      providerApi.supportTickets({ status: statusFilter || undefined }),
      providerApi.team({ ...scope, page: 1, pageSize: 50 }),
    ]).then(([ticketRows, teamPage]) => {
      if (!live) return;
      setTickets(Array.isArray(ticketRows) ? ticketRows : []);
      setTeam(teamPage.data ?? []);
    }).catch((reason) => {
      if (live) setError(reason instanceof Error ? reason.message : 'Unable to load support queue.');
    }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [scope.organizationId, statusFilter, revision]);

  const activeId = id ?? providerText(tickets[0]?.id, '');
  useEffect(() => {
    if (!activeId) { setDetail(null); return; }
    let live = true;
    void providerApi.supportTicket(activeId).then((value) => {
      if (!live) return;
      setDetail(value);
      const ticket = asRecord(value.ticket);
      setNextStatus(providerText(ticket.status, 'OPEN'));
      setAssignee(providerText(ticket.assignedTo ?? ticket.assigned_to, ''));
    }).catch((reason) => {
      if (live) setError(reason instanceof Error ? reason.message : 'Unable to load ticket thread.');
    });
    return () => { live = false; };
  }, [activeId, revision]);

  async function sendReply(event: FormEvent) {
    event.preventDefault(); if (!account || !activeId || !reply.trim() || busy) return;
    setBusy(true); setError('');
    try {
      await providerApi.replySupportTicket(activeId, reply.trim());
      setReply('');
      reload(n => n + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to send reply.');
    } finally { setBusy(false); }
  }

  async function applyStatus() {
    if (!account || !activeId || !nextStatus || busy) return;
    setBusy(true); setError('');
    try {
      await providerApi.updateSupportTicketStatus(activeId, nextStatus);
      reload(n => n + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to update ticket status.');
    } finally { setBusy(false); }
  }

  async function applyAssign() {
    if (!account || !activeId || !assignee || busy) return;
    setBusy(true); setError('');
    try {
      await providerApi.assignSupportTicket(activeId, assignee);
      reload(n => n + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to assign ticket.');
    } finally { setBusy(false); }
  }

  const ticket = asRecord(detail?.ticket);
  const messages = asArray(detail?.messages);
  const isAdmin = account?.role === 'provider_admin';

  return <ProviderPage eyebrow="Governance / support" title="Support workspace" description="Organization-scoped customer tickets, assignment, and responses." actions={<ProviderButton kind="secondary" disabled={loading} onClick={() => reload(n => n + 1)}>Refresh</ProviderButton>}>
    <ProviderState loading={loading} error={!tickets.length && error ? error : undefined}>
      {error && tickets.length > 0 && <p className="cp-provider-form-error" role="alert">{error}</p>}
      <div className="cp-provider-grid cp-provider-grid-2">
        <ProviderPanel title="Organization ticket queue" icon="support">
          <div className="cp-provider-filter"><label className="cp-provider-field"><span>Status</span><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="">All statuses</option>{['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED'].map(s => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}</select></label></div>
          {tickets.length ? <ul className="cp-provider-list">{tickets.map(row => <li key={providerText(row.id)}><div><button type="button" className="cp-provider-link-button" onClick={() => navigate(`/provider/support/${providerText(row.id)}`)}>{providerText(row.subject)}</button><span>{providerText(row.customerName, providerText(row.customerId))} · {providerText(row.priority)}</span></div><ProviderStatus value={row.status} /></li>)}</ul> : <p className="cp-provider-empty-note">No support tickets belong to this organization or account.</p>}
        </ProviderPanel>
        <ProviderPanel title={ticket.id ? providerText(ticket.subject, 'Ticket thread') : 'Select a ticket'} icon="message">
          {ticket.id ? <>
            <dl className="cp-provider-kv">
              <div><dt>Customer</dt><dd>{providerText(ticket.customerName, providerText(ticket.customerId))}</dd></div>
              <div><dt>Priority</dt><dd>{providerText(ticket.priority)}</dd></div>
              <div><dt>Status</dt><dd><ProviderStatus value={ticket.status} /></dd></div>
              <div><dt>Assigned to</dt><dd>{providerText(team.find(m => m.id === (ticket.assignedTo ?? ticket.assigned_to))?.fullName, providerText(ticket.assignedTo ?? ticket.assigned_to, 'Unassigned'))}</dd></div>
            </dl>
            <p className="cp-provider-empty-note">{providerText(ticket.description)}</p>
            <div className="cp-provider-form-grid">
              <label className="cp-provider-field"><span>Status</span><select value={nextStatus} onChange={e => setNextStatus(e.target.value)}>{['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED'].map(s => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}</select></label>
              <ProviderButton kind="secondary" type="button" disabled={busy} onClick={() => void applyStatus()}>Update status</ProviderButton>
              {isAdmin && <>
                <label className="cp-provider-field"><span>Assign member</span><select value={assignee} onChange={e => setAssignee(e.target.value)}><option value="">Select member…</option>{team.map(m => <option key={providerText(m.id)} value={providerText(m.id)}>{providerText(m.fullName)} ({providerText(m.role)})</option>)}</select></label>
                <ProviderButton kind="secondary" type="button" disabled={busy || !assignee} onClick={() => void applyAssign()}>Assign</ProviderButton>
              </>}
            </div>
            <h3 className="cp-provider-subtitle">Conversation</h3>
            {messages.length ? messages.map((msg, i) => <div className="cp-provider-transcript" key={providerText(msg.id, String(i))}><span>{providerText(msg.senderRole)} {msg.senderName ? `· ${providerText(msg.senderName)}` : ''}</span><p>{providerText(msg.message)}</p><time>{providerDate(msg.createdAt)}</time></div>) : <p className="cp-provider-empty-note">No replies yet.</p>}
            {ticket.status !== 'CLOSED' && <form className="cp-provider-filter" onSubmit={sendReply}><label className="cp-provider-field"><span>Reply to customer</span><textarea required value={reply} onChange={e => setReply(e.target.value)} placeholder="Write a response..." /></label><ProviderButton disabled={busy}>{busy ? 'Sending…' : 'Send reply'}</ProviderButton></form>}
          </> : <p className="cp-provider-empty-note">Select a ticket from the queue to view messages, assign staff, or update status.</p>}
        </ProviderPanel>
      </div>
    </ProviderState>
  </ProviderPage>;
}

export function ProviderAuditPage() { return <ScopeRequired><AuditContent /></ScopeRequired>; }
function AuditContent() {
  const scope = useProviderScope()!;
  const [result, setResult] = useState<Page<JsonRecord> | null>(null); const [page, setPage] = useState(1); const [revision, reload] = useState(0);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [search, setSearch] = useState('');
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    void providerApi.activity({ ...scope, page, pageSize: 25 }).then(value => { if (live) setResult(value); }).catch(reason => { if (live) setError(String(reason instanceof Error ? reason.message : reason)); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [scope.organizationId, page, revision]);
  const rows = (result?.data ?? []).filter(row => [row.eventType, row.entityType, row.entityId, row.reason, row.actorName, row.actorEmail].some(value => providerText(value).toLowerCase().includes(search.toLowerCase())));
  return <ProviderPage eyebrow="Governance / audit" title="Audit activity" description="Read-only organization-scoped operational evidence." actions={<ProviderButton kind="secondary" onClick={() => reload(x => x + 1)}>Refresh</ProviderButton>}>
    <ProviderPanel title="Activity history" icon="activity">
      <label className="cp-provider-field"><span>Search current page</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Action, actor, entity or reason"/></label>
      <ProviderState loading={loading} error={error} empty={!loading && !error && !rows.length}>
        <div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Time</th><th>Actor</th><th>Event</th><th>Entity</th><th>Reason</th></tr></thead><tbody>{rows.map((row, i) => <tr key={providerText(row.id, String(i))}><td>{providerDate(row.createdAt)}</td><td><strong>{providerText(row.actorName, providerText(row.actorId, 'System'))}</strong><span>{providerText(row.actorEmail, '')}</span></td><td>{providerText(row.eventType)}</td><td>{providerText(row.entityType)}<span>{providerText(row.entityId)}</span></td><td>{providerText(row.reason)}</td></tr>)}</tbody></table></div>
      </ProviderState>
      <div className="cp-provider-pagination"><span>Page {page} of {pageCount(result)}</span><div className="cp-provider-pagination-actions"><ProviderButton kind="secondary" disabled={loading || page <= 1} onClick={() => setPage(p => p - 1)}>Previous</ProviderButton><ProviderButton kind="secondary" disabled={loading || page >= pageCount(result)} onClick={() => setPage(p => p + 1)}>Next</ProviderButton></div></div>
    </ProviderPanel>
  </ProviderPage>;
}

export function ProviderSettingsPage() {
  const { account, refresh } = useAuth(); const navigate = useNavigate();
  const [fullName, setFullName] = useState(account?.fullName ?? '');
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  useEffect(() => { setFullName(account?.fullName ?? ''); }, [account?.fullName]);
  async function save(event: FormEvent) { event.preventDefault(); setBusy(true); setMessage(''); setError(''); try { await providerApi.updateProfile({ fullName: fullName.trim() }); await refresh(); setMessage('Profile updated.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update profile.'); } finally { setBusy(false); } }
  async function logoutAll() { if (!window.confirm('Sign out of all sessions, including this one?')) return; setBusy(true); setError(''); try { await providerApi.logoutAll(); await refresh(); navigate('/sign-in', { replace: true }); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to revoke sessions.'); } finally { setBusy(false); } }
  return <ProviderPage eyebrow="Governance / account" title="Settings" description="Manage your personal profile and server-managed sessions."><div className="cp-provider-grid cp-provider-grid-2"><ProviderPanel title="Profile" icon="profile"><form className="cp-provider-filter" onSubmit={save}><label className="cp-provider-field"><span>Full name</span><input required maxLength={200} value={fullName} onChange={e => setFullName(e.target.value)}/></label><label className="cp-provider-field"><span>Email</span><input readOnly value={account?.email ?? ''}/></label><ProviderButton disabled={busy}>Save profile</ProviderButton></form></ProviderPanel><ProviderPanel title="Session security" icon="security"><p>Revoke all active sessions, including this browser. Your organization membership and account role remain unchanged.</p><ProviderButton kind="danger" disabled={busy} onClick={() => void logoutAll()}>Sign out of all sessions</ProviderButton></ProviderPanel></div>{message && <p className="cp-provider-success" role="status">{message}</p>}{error && <p className="cp-provider-form-error" role="alert">{error}</p>}</ProviderPage>;
}

export function ProviderTeamPage() { return <ScopeRequired><TeamContent /></ScopeRequired>; }
function TeamContent() {
  const scope = useProviderScope()!;
  const [result, setResult] = useState<Page<JsonRecord> | null>(null);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [revision, reload] = useState(0);
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    void providerApi.team({ ...scope, page: 1, pageSize: 50 }).then(value => { if (live) setResult(value); }).catch(reason => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load organization team.'); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [scope.organizationId, revision]);
  const rows = result?.data ?? [];
  return <ProviderPage eyebrow="Governance / team" title="Team management" description="Authorized members belonging to the selected provider organization." actions={<ProviderButton kind="secondary" disabled={loading} onClick={() => reload(n => n + 1)}>Refresh</ProviderButton>}>
    <ProviderPanel title="Organization members" icon="profile">
      <ProviderState loading={loading} error={error} empty={!loading && !error && !rows.length}>
        <div className="cp-provider-table-wrap"><table className="cp-provider-table"><thead><tr><th>Member</th><th>Platform role</th><th>Org role</th><th>Status</th><th>Joined</th></tr></thead><tbody>{rows.map(row => <tr key={providerText(row.id)}><td><strong>{providerText(row.fullName)}</strong><span>{providerText(row.email)}</span></td><td>{providerText(row.role)}</td><td>{providerText(row.memberRole)}</td><td><ProviderStatus value={row.status} /></td><td>{providerDate(row.joinedAt)}</td></tr>)}</tbody></table></div>
      </ProviderState>
    </ProviderPanel>
  </ProviderPage>;
}

export function ProviderNotificationsPage() {
  const { account } = useAuth(); const dispatch = useAppDispatch();
  const [rows, setRows] = useState<JsonRecord[]>([]); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(''); const [revision, reload] = useState(0); const [onlyUnread, setOnlyUnread] = useState(false);
  useEffect(() => {
    if (!account) return; let live = true; setLoading(true); setError('');
    void providerApi.notifications().then(value => {
      if (!live) return;
      setRows(value);
      dispatch(setUnreadNotifications(value.filter(row => !row.readAt).length));
    }).catch(reason => { if (live) setError(reason instanceof Error ? reason.message : 'Unable to load notifications.'); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [account?.id, revision, dispatch]);
  async function mark(id?: string) {
    if (!account) return; setBusy(true); setError('');
    try {
      if (id) await providerApi.markNotificationRead(id);
      else await providerApi.markAllNotificationsRead();
      reload(x => x + 1);
      window.dispatchEvent(new Event('cloudpilot-provider-notifications-changed'));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update notifications.'); } finally { setBusy(false); }
  }
  const visible = rows.filter(row => !onlyUnread || !row.readAt);
  return <ProviderPage eyebrow="Governance / notifications" title="Notifications" description="Your account notifications, not an organization-wide alert feed." actions={<><ProviderButton kind="secondary" onClick={() => reload(x => x + 1)}>Refresh</ProviderButton><ProviderButton disabled={busy || loading || !rows.some(row => !row.readAt)} onClick={() => void mark()}>Mark all read</ProviderButton></>}>
    <ProviderPanel title="Inbox" icon="bell"><label className="cp-provider-check"><input type="checkbox" checked={onlyUnread} onChange={e => setOnlyUnread(e.target.checked)}/> Unread only</label><ProviderState loading={loading} error={error} empty={!loading && !error && !visible.length}><ul className="cp-provider-list">{visible.map(row => <li key={providerText(row.id)}><div><strong>{providerText(row.title, providerText(row.notificationType ?? row.type, 'Notification'))}</strong><span>{providerText(row.message ?? row.body)}</span><time>{providerDate(row.createdAt)}</time></div>{!row.readAt ? <ProviderButton kind="secondary" disabled={busy} onClick={() => void mark(providerText(row.id))}>Mark read</ProviderButton> : <span>Read</span>}</li>)}</ul></ProviderState></ProviderPanel>
  </ProviderPage>;
}
