import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
export function useProviderMotion(route: string) {
 const ref = useRef<HTMLDivElement>(null);
 useEffect(() => {
  const root = ref.current; if (!root) return;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let stop: (() => void) | undefined;
  const start = () => {
   stop?.(); if (media.matches) return;
   const seen = new WeakSet<Element>(); const ctx = gsap.context(() => {}, root);
   const selectors = '[data-portal-reveal], .cp-provider-template-card, .cp-provider-vm-card, .cp-provider-transcript, .cp-provider-chart-bar, .cp-provider-chart-line, .cp-provider-ring-segment, .cp-provider-state-bar i b, .cp-provider-hero-art img, .cp-provider-section-art img';
   let frame = 0; const pending = new Set<Element>();
   const scan = () => { frame = 0; root.querySelectorAll(selectors).forEach(el => { if (!seen.has(el)) { seen.add(el); observer?.observe(el); if (!observer) pending.add(el); } }); if (!observer) animate(); };
   const animate = () => { const elements = [...pending].filter(el => el.isConnected && root.contains(el)); pending.clear(); const standard: Element[] = [];
    ctx.add(() => { for (const el of elements) {
     if (el.matches('.cp-provider-chart-bar, .cp-provider-state-bar i b')) { const vertical = el.matches('.cp-provider-chart-bar'); gsap.fromTo(el, vertical ? {scaleY:0} : {scaleX:0}, {scaleX:1,scaleY:1,transformOrigin:vertical?'bottom':'left',duration:.6,ease:'power2.out',clearProps:'transform,transformOrigin',overwrite:'auto'}); }
     else if (el.matches('.cp-provider-chart-line') && el instanceof SVGPathElement) { const length = el.getTotalLength(); if (length) gsap.fromTo(el,{strokeDasharray:length,strokeDashoffset:length},{strokeDashoffset:0,duration:.6,clearProps:'strokeDasharray,strokeDashoffset',overwrite:'auto'}); }
     else if (el.matches('.cp-provider-ring-segment')) gsap.fromTo(el,{opacity:.3},{opacity:1,duration:.6,clearProps:'opacity',overwrite:'auto'});
     else if (el.matches('img')) gsap.fromTo(el,{scale:1.04},{scale:1,duration:.6,clearProps:'transform',overwrite:'auto'});
     else if (el instanceof HTMLElement && !el.contains(document.activeElement)) standard.push(el);
    } const outer = standard.filter(el => !standard.some(parent => parent !== el && parent.contains(el))); if (outer.length) gsap.fromTo(outer,{y:9,opacity:.75},{y:0,opacity:1,duration:.4,stagger:{amount:.16},ease:'power2.out',clearProps:'transform,opacity',overwrite:'auto'}); }); };
   const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) { observer?.unobserve(entry.target); pending.add(entry.target); } }); animate(); },{threshold:.03});
   const mutation = new MutationObserver(() => { if (!frame) frame=requestAnimationFrame(scan); }); mutation.observe(root,{childList:true,subtree:true}); scan();
   stop = () => { mutation.disconnect(); observer?.disconnect(); cancelAnimationFrame(frame); pending.clear(); ctx.revert(); };
  }; start(); media.addEventListener('change',start); return () => { stop?.(); media.removeEventListener('change',start); };
 }, [route]); return ref;
}
