import { useId } from 'react';
import { Link } from 'react-router-dom';
import { PortalOrbit } from './PortalVisuals';
import type { UsageRecord, Vm } from '../../lib/api/portal';

/** Display-only helpers. Never synthesize samples, estimates or currency totals. */
export function finiteDisplayNumber(value: unknown): number | null {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}
function firstValue(record: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) if (record[key] !== null && record[key] !== undefined) return record[key];
  return undefined;
}
export function orderedUsage(records: UsageRecord[]) {
  return records.map(record => ({ record, time: Date.parse(String(firstValue(record, ['recordedAt', 'recorded_at', 'createdAt', 'created_at']) ?? '')) }))
    .filter(sample => Number.isFinite(sample.time)).sort((a, b) => a.time - b.time);
}
export function percentValue(value: unknown): number | null {
  const n = finiteDisplayNumber(value);
  return n !== null && n >= 0 && n <= 100 ? n : null;
}
function sampleDate(ms: number) { return new Date(ms).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
const series = [
  { label: 'CPU utilization', keys: ['cpuPercent', 'cpu_percent'], color: 'var(--portal-accent)' },
  { label: 'Memory utilization', keys: ['memoryPercent', 'memory_percent', 'ram_percent', 'ramPercent'], color: 'var(--portal-primary)' },
  { label: 'Storage utilization', keys: ['storagePercent', 'storage_percent'], color: 'var(--cp-color-secondary-medium)' },
] as const;
export function UsageCharts({ records }: { records: UsageRecord[] }) {
  const samples = orderedUsage(records);
  if (!samples.length) return <p className="cp-chart-empty">No timestamped samples are available for a chart. The original returned records are shown below.</p>;
  return <div className="cp-chart-grid">{series.map(item => <UsageChart key={item.label} label={item.label} keys={[...item.keys]} color={item.color} samples={samples} />)}</div>;
}
function UsageChart({ label, keys, color, samples }: { label: string; keys: string[]; color: string; samples: ReturnType<typeof orderedUsage> }) {
  const id = useId();
  const first = samples[0].time, last = samples[samples.length - 1].time;
  const points = samples.map(sample => {
    const value = percentValue(firstValue(sample.record, keys));
    return { time: sample.time, value, x: 30 + (last === first ? .5 : (sample.time - first) / (last - first)) * 220, y: value === null ? null : 110 - value };
  });
  const observed = points.filter((point): point is typeof point & { value: number; y: number } => point.value !== null && point.y !== null);
  const latest = points[points.length - 1];
  // Break the line on missing/invalid values; keep valid samples as points.
  let path = '', previousValid = false;
  for (const point of points) {
    if (point.y === null) { previousValid = false; continue; }
    path += `${previousValid ? ' L' : ' M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
    previousValid = true;
  }
  return <figure className="cp-chart-card" data-portal-reveal>
    <figcaption id={id}>{label}<strong>{latest.value === null ? '—' : `${latest.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`}</strong></figcaption>
    {observed.length ? <>
      <svg viewBox="0 0 260 124" role="img" aria-labelledby={id}>
        <desc>Actual timestamped samples; missing values break the line. Exact returned values are in the usage table.</desc>
        {[0, 25, 50, 75, 100].map(tick => <g key={tick}><line className="cp-chart-gridline" x1="30" x2="250" y1={110 - tick} y2={110 - tick}/><text className="cp-chart-axis" x="24" y={113 - tick} textAnchor="end">{tick}</text></g>)}
        <path className="cp-chart-line" d={path} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        {observed.map((point, i) => <circle key={`${point.time}-${i}`} className="cp-chart-point" cx={point.x} cy={point.y} r="2.6" fill={color}><title>{sampleDate(point.time)} · {point.value}%</title></circle>)}
      </svg><div className="cp-chart-foot"><span>{sampleDate(first)}</span><span>{sampleDate(last)}</span></div>
      <span className="cp-chart-caption">{observed.length} returned sample{observed.length === 1 ? '' : 's'} · latest timestamp value above</span>
    </> : <p className="cp-chart-empty">No valid percentage samples in the returned records.</p>}
  </figure>;
}
export function ResourceStateChart({ vms }: { vms?: Vm[] }) {
  if (vms === undefined) return <p className="cp-chart-empty">Resource status is unavailable. No values have been estimated.</p>;
  if (vms.length === 0) return <div className="cp-chart-empty cp-resource-empty"><PortalOrbit icon="usage"/><strong>No owned virtual machines yet</strong><span>Resource activity appears after a VM is provisioned.</span><Link className="cp-inline-link" to="/app/catalog">Explore the VM catalog</Link></div>;
  const running = vms.filter(vm => String(vm.state ?? '').toUpperCase() === 'RUNNING').length;
  const stopped = vms.filter(vm => String(vm.state ?? '').toUpperCase() === 'STOPPED').length;
  const values = [{ label: 'Running', value: running }, { label: 'Stopped', value: stopped }, { label: 'Other states', value: vms.length - running - stopped }];
  return <div><p className="cp-page-description">State distribution of {vms.length} VM{vms.length === 1 ? '' : 's'} returned by your workspace.</p><div className="cp-state-bars">{values.map(item => <div className="cp-state-bar" key={item.label}><span>{item.label}</span><span className="cp-bar-track" aria-hidden="true"><span className="cp-bar-fill" style={{ width: `${item.value / vms.length * 100}%` }} /></span><strong>{item.value}</strong></div>)}</div><Link className="cp-inline-link" to="/app/usage">Explore resource usage →</Link></div>;
}
export function CurrencyBalanceBars({ totals }: { totals: Record<string, unknown>[] }) {
  // Only compare amounts within one returned currency group. Decimal text stays unchanged.
  const keys = ['issued', 'paid', 'outstanding', 'overdue'] as const;
  return <div className="cp-balance-visual">{totals.map((item, i) => {
    const currency = typeof item.currency === 'string' && item.currency.trim() ? item.currency : null;
    if (!currency) return null;
    const values = keys.map(key => ({ key, raw: item[key], value: finiteDisplayNumber(item[key]) }));
    const max = Math.max(0, ...values.map(v => v.value !== null && v.value >= 0 ? v.value : 0));
    return <div key={`${currency}-${i}`} className="cp-balance-group" data-portal-reveal><h3>{currency} · reported balances</h3>{values.map(value => <div className="cp-balance-row" key={value.key}><span>{value.key[0].toUpperCase() + value.key.slice(1)}</span><span className="cp-bar-track" aria-hidden="true"><span className="cp-bar-fill" style={{ width: `${value.value !== null && value.value >= 0 && max > 0 ? value.value / max * 100 : 0}%` }} /></span><strong>{value.value === null ? '—' : String(value.raw)}</strong></div>)}<p className="cp-chart-caption">Relative bar lengths within this currency only. Negative or unavailable values have no bar; exact amounts below.</p></div>;
  })}</div>;
}
