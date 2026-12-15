import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * MP01.1 visual motion controller. Observe content arriving after API responses,
 * not just the initial loading screen. All animation is scoped to this shell;
 * animation callbacks never read or mutate backend state.
 */
export function usePortalMotion(route: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup: (() => void) | undefined;
    const start = () => {
      cleanup?.(); cleanup = undefined;
      if (media.matches) return;
      const seen = new WeakSet<Element>();
      let frame = 0;
      const context = gsap.context(() => {}, root);
      const reveal = '[data-portal-reveal], .cp-metric, .cp-vm-card, .cp-table-wrap, .cp-filter-bar, .cp-message, .cp-choice, .cp-chart-card, .cp-setup-banner, .cp-state, .cp-panel-art, .cp-processing';
      const detail = '.cp-bar-fill, .cp-chart-line, .cp-hero-art img, .cp-step.is-current .cp-step-marker';
      const queue = new Set<Element>();
      function animateDetails(el: Element) {
        if (el.matches('.cp-bar-fill')) {
          context.add(() => { gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, transformOrigin: 'left center', duration: .6, ease: 'power2.out', clearProps: 'transform,transformOrigin', overwrite: 'auto' }); });
        } else if (el.matches('.cp-chart-line') && el instanceof SVGPathElement) {
          const length = el.getTotalLength();
          if (length > 0) context.add(() => { gsap.fromTo(el, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: .6, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset', overwrite: 'auto' }); });
        } else if (el.matches('.cp-hero-art img')) {
          context.add(() => { gsap.fromTo(el, { scale: 1.045, x: 8 }, { scale: 1, x: 0, duration: .65, ease: 'power2.out', clearProps: 'transform', overwrite: 'auto' }); });
        } else if (el.matches('.cp-step.is-current .cp-step-marker')) {
          context.add(() => { gsap.fromTo(el, { scale: .85 }, { scale: 1, duration: .25, ease: 'back.out(1.35)', clearProps: 'transform', overwrite: 'auto' }); });
        }
      }
      const intersection = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          intersection?.unobserve(entry.target);
          if (entry.target.isConnected) queue.add(entry.target);
        }
        schedule();
      }, { threshold: .04 });
      function schedule() {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const batch = Array.from(queue).filter(el => el.isConnected && root!.contains(el));
          queue.clear();
          const special = batch.filter(el => el.matches(detail));
          const regular = batch.filter(el => el instanceof HTMLElement && el.matches(reveal) && !el.matches(detail) && !el.contains(document.activeElement));
          // Prevent double translation of nested panels/cards.
          const outer = regular.filter(el => !regular.some(parent => parent !== el && parent.contains(el)));
          if (outer.length) context.add(() => {
            gsap.fromTo(outer, { y: 10, opacity: .8 }, { y: 0, opacity: 1, duration: .4, stagger: Math.min(.045, .22 / Math.max(1, outer.length - 1)), ease: 'power2.out', clearProps: 'transform,opacity', overwrite: 'auto' });
          });
          special.forEach(animateDetails);
        });
      }
      const scan = () => {
        root.querySelectorAll(`${reveal}, ${detail}`).forEach(el => {
          if (seen.has(el)) return;
          seen.add(el);
          if (intersection) intersection.observe(el); else queue.add(el);
        });
        schedule();
      };
      const mutations = new MutationObserver(records => {
        let changed = false;
        for (const record of records) {
          if (record.type === 'childList' && record.addedNodes.length) changed = true;
          // The same step element may become current when a persisted step changes.
          if (record.type === 'attributes' && record.target instanceof HTMLElement && record.target.matches('.cp-step.is-current')) {
            const marker = record.target.querySelector('.cp-step-marker');
            if (marker) { queue.add(marker); changed = true; }
          }
        }
        if (changed) scan();
      });
      mutations.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      scan();
      cleanup = () => { mutations.disconnect(); intersection?.disconnect(); if (frame) cancelAnimationFrame(frame); queue.clear(); context.revert(); };
    };
    start();
    media.addEventListener('change', start);
    return () => { media.removeEventListener('change', start); cleanup?.(); };
  }, [route]);
  return ref;
}
