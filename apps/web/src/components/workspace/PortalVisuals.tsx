import type { CSSProperties } from 'react';
import { CloudPilotLogo } from '../brand/CloudPilotLogo';

/** A dependency-free, consistent line-icon family. Decorative only; labels remain text. */
const paths: Record<string, string> = {
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  ai: 'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z M19 3v4 M17 5h4',
  catalog: 'M3 6l9-4 9 4-9 4z M3 6v6l9 4 9-4V6 M3 12v6l9 4 9-4v-6 M12 10v12',
  offers: 'M3 3h10l8 8-10 10-8-8z M7 7h.01',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6 M9 16h4',
  server: 'M3 4h18v7H3z M3 13h18v7H3z M7 7.5h.01 M7 16.5h.01 M11 7.5h6 M11 16.5h6',
  usage: 'M3 3v18h18 M5 15l5-5 4 3 6-8',
  billing: 'M3 6h18v14H3z M3 10h18 M7 15h4 M16 15h2 M5 6V4h14v2',
  invoice: 'M5 3h10l4 4v14H5z M15 3v5h4 M8 11h8 M8 15h8 M8 18h4',
  support: 'M4 13v-2a8 8 0 0 1 16 0v2 M4 13H2v5h5v-5z M20 13h2v5h-5v-5z M20 18c0 3-2 4-6 4',
  bell: 'M5 17h14l-2-4V9a5 5 0 0 0-10 0v4z M10 20a2 2 0 0 0 4 0',
  profile: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-2a8 8 0 0 1 16 0v2z',
  security: 'M12 2l8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z M8 12l3 3 5-6',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  moon: 'M20 15a8 8 0 0 1-11-11A9 9 0 1 0 20 15z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  menu: 'M3 6h18 M3 12h18 M3 18h18',
  close: 'M5 5l14 14 M19 5L5 19',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  check: 'M4 12l5 5L20 6',
  alert: 'M12 3L2 21h20z M12 9v5 M12 17h.01',
  cloud: 'M7 18a5 5 0 1 1 1-10 7 7 0 0 1 13 4 4 4 0 0 1-4 6z',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  scale: 'M4 20L20 4 M12 4h8v8 M4 12v8h8',
  message: 'M3 4h18v13H10l-7 4z M7 9h10 M7 13h7',
};
export function PortalIcon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return <svg className={`cp-portal-icon ${className}`} aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] ?? paths.cloud} /></svg>;
}

const artwork = {
  cloud: 'cloud-ecosystem.webp',
  configuration: 'cloud-resource-configuration.webp',
  negotiation: 'cloud-ai-negotiation.webp',
  operations: 'cloud-lifecycle-management.webp',
} as const;
export type ArtworkKind = keyof typeof artwork;
export function PortalArt({ kind, className = '', eager = false }: { kind: ArtworkKind; className?: string; eager?: boolean }) {
  // Reuse the approved, already-local CloudPilot images, not UI screenshots.
  return <div className={`cp-art cp-art-${kind} ${className}`} aria-hidden="true"><img src={`${import.meta.env.BASE_URL}assets/onboarding/images/${artwork[kind]}`} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} /></div>;
}

/** Small editorial illustration: a central icon on a technical orbit, not a status indicator. */
export function PortalOrbit({ icon = 'cloud', className = '' }: { icon?: string; className?: string }) {
  return <div className={`cp-orbit-art ${className}`} aria-hidden="true"><svg viewBox="0 0 144 100" fill="none" focusable="false"><ellipse cx="72" cy="50" rx="62" ry="32" transform="rotate(-22 72 50)" stroke="currentColor" strokeOpacity=".25" strokeDasharray="3 5"/><ellipse cx="72" cy="50" rx="53" ry="38" transform="rotate(22 72 50)" stroke="currentColor" strokeOpacity=".15"/><circle cx="72" cy="50" r="35" stroke="currentColor" strokeOpacity=".18"/><circle cx="21" cy="66" r="4" fill="currentColor" fillOpacity=".55"/><circle cx="120" cy="29" r="4" fill="currentColor" fillOpacity=".55"/><circle cx="94" cy="85" r="2" fill="currentColor" fillOpacity=".35"/></svg><span className="cp-orbit-center"><PortalIcon name={icon} size={30}/></span></div>;
}

export function PortalProcessing({ label }: { label: string }) {
  return <div className="cp-processing" role="status"><span className="cp-processing-mark" aria-hidden="true"><CloudPilotLogo version="ai" state="processing" size={26} title="" /></span><span>{label}</span><span className="cp-processing-dots" aria-hidden="true">{[0, 1, 2].map(i => <i key={i} style={{ '--cp-dot-index': i } as CSSProperties}/>)}</span></div>;
}

export function metricIcon(label: string): string {
  if (/offer|deal|review|accepted|expired/i.test(label)) return 'offers';
  if (/vm|running|stopped|states/i.test(label)) return 'server';
  if (/order/i.test(label)) return 'orders';
  if (/usage|billable|runtime/i.test(label)) return 'usage';
  if (/invoice|issued|paid|outstanding|balance|bill|due|estimate/i.test(label)) return 'billing';
  return 'overview';
}
