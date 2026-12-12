import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import type { StageState } from './stage'

gsap.registerPlugin(CustomEase, DrawSVGPlugin, ScrambleTextPlugin)
// Theme A's own curve: --cp-ease.
CustomEase.create('cp', '0.2,0,0,1')

/** Start of each act in seconds, exactly as in the approved blueprint. */
export const ACTS = {
  ask: 0,
  understand: 2.4,
  agree: 3.8,
  provision: 5,
  reveal: 6.4,
  enter: 8.2,
  end: 9,
} as const

export const AGREED_DISCOUNT = 7
export const STATUS_MESSAGES = ['Allocating resources', 'Booting virtual machine', 'Ready']

export interface SplashElements {
  words: HTMLElement[]
  /** Per word: how far right it is, 0 to 1. Letters dissolve from left to right. */
  wordPositions: number[]
  specs: HTMLElement[]
  rules: HTMLElement
  labels: HTMLElement
  deal: HTMLElement
  discount: HTMLElement
  status: HTMLElement
  letters: SVGPathElement[]
  tagline: HTMLElement[]
  page: HTMLElement | null
}

const SPEC_CHARACTERS = 'GBSDRAMvCPU0123456789'

function addWordmark(tl: gsap.core.Timeline, el: SplashElements, outlineAt: number, fillAt: number) {
  tl.set(el.letters, { opacity: 1 }, outlineAt)
  tl.fromTo(
    el.letters,
    { drawSVG: '0%' },
    { drawSVG: '100%', duration: 0.5, stagger: { amount: 0.2 }, ease: 'power2.inOut' },
    outlineAt,
  )
  tl.to(el.letters, { fillOpacity: 1, duration: 0.3, stagger: { amount: 0.2 }, ease: 'none' }, fillAt)
  // The outline would leave the letters slightly too heavy, so it goes once they are solid.
  tl.to(el.letters, { strokeOpacity: 0, duration: 0.2, ease: 'none' }, fillAt + 0.4)
}

function addDoorway(tl: gsap.core.Timeline, state: StageState, el: SplashElements, at: number, duration: number) {
  tl.addLabel('enter', at)
  tl.to([...el.letters, ...el.tagline], { opacity: 0, duration: duration * 0.3, ease: 'none' }, at)
  tl.to(state, { zoom: 1, duration, ease: 'sine.in' }, at)
  if (el.page) {
    tl.fromTo(
      el.page,
      { scale: 0.9, transformOrigin: '50vw 50vh' },
      {
        scale: 1,
        duration: duration * 0.75,
        ease: 'cp',
        // Skipping must never show a shrunken page, so it is only scaled during the doorway.
        immediateRender: false,
        clearProps: 'transform,transformOrigin',
      },
      at + duration * 0.25,
    )
  }
}

/** The full story: nine seconds, six acts. */
export function buildFullTimeline(state: StageState, el: SplashElements): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'cp' } })

  // 1. Ask
  tl.addLabel('ask', ACTS.ask)
  tl.fromTo(state, { dotOpacity: 0 }, { dotOpacity: 1, duration: 0.5 }, 0)
  tl.fromTo(
    el.words,
    { opacity: 0, yPercent: 40 },
    { opacity: 1, yPercent: 0, duration: 0.5, stagger: { amount: 0.7 } },
    0.3,
  )
  tl.fromTo(el.rules, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'none' }, 0.4)

  // 2. Understand
  const understand = ACTS.understand
  tl.addLabel('understand', understand)
  tl.to(state, { dotMove: 1, duration: 0.8, ease: 'power2.inOut' }, understand)
  const becomesSpec = new Set(el.specs.map((spec) => spec.dataset.from))
  el.words.forEach((word, index) => {
    // A word that turns into a specification hands over at once. The rest leave with their particles.
    const turns = becomesSpec.has(word.textContent ?? '')
    tl.to(
      word,
      { opacity: 0, duration: turns ? 0.12 : 0.22, ease: 'none' },
      understand + (turns ? 0.04 : 0.04 + el.wordPositions[index] * 0.4),
    )
  })
  tl.to(state, { gather: 1, duration: 1.4, ease: 'none' }, understand)
  tl.to(state, { tilt: 1, duration: 1.4, ease: 'power2.inOut' }, understand)
  tl.set(el.specs, { opacity: 1 }, understand + 0.1)
  tl.to(state, { specs: 1, duration: 0.8 }, understand + 0.1)
  for (const spec of el.specs) {
    tl.to(
      spec,
      {
        duration: 0.8,
        ease: 'none',
        scrambleText: { text: spec.dataset.spec ?? '', chars: SPEC_CHARACTERS, speed: 0.6 },
      },
      understand + 0.1,
    )
  }

  // 3. Agree
  const agree = ACTS.agree
  tl.addLabel('agree', agree)
  tl.to(state, { arcs: 1, duration: 0.9, ease: 'power2.inOut' }, agree)
  tl.fromTo([el.deal, el.labels], { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, agree)
  const deal = { percent: 0 }
  tl.to(
    deal,
    {
      percent: AGREED_DISCOUNT,
      duration: 0.8,
      ease: 'power2.inOut',
      onUpdate: () => {
        el.discount.textContent = `${Math.round(deal.percent)}%`
      },
    },
    agree + 0.1,
  )
  tl.to(state, { specsIn: 1, duration: 0.5, ease: 'power2.in' }, agree + 0.25)
  tl.to(state, { merged: 1, duration: 0.3, ease: 'none' }, agree + 0.9)
  tl.to(state, { pulse: 1, duration: 0.12, ease: 'power2.out' }, agree + 0.9)
  tl.to(state, { pulse: 0, duration: 0.5, ease: 'power2.inOut' }, agree + 1.02)
  tl.to(el.labels, { opacity: 0, duration: 0.3, ease: 'none' }, agree + 0.9)
  tl.to(el.rules, { opacity: 0, duration: 0.5, ease: 'none' }, agree + 0.9)

  // 4. Provision
  const provision = ACTS.provision
  tl.addLabel('provision', provision)
  tl.to(el.deal, { opacity: 0, duration: 0.25, ease: 'none' }, provision)
  // All three clouds of particles gather early, so the next layer is always visible before it is solid.
  ;[0.45, 0.65, 0.85].forEach((duration, index) => {
    tl.to(state.fly, { [index]: 1, duration, ease: 'none' }, provision - 0.1 + index * 0.05)
  })
  ;[0, 0.35, 0.7].forEach((offset, index) => {
    tl.to(state.build, { [index]: 1, duration: 0.5, ease: 'none' }, provision + offset)
    tl.to(state.drop, { [index]: 0, duration: 0.5, ease: 'back.out(1.2)' }, provision + offset)
  })
  tl.to(state, { dotFit: 1, duration: 0.5 }, provision + 0.35)
  tl.to(state, { frontCut: 1, duration: 0.8, ease: 'power1.inOut' }, provision + 0.6)
  STATUS_MESSAGES.forEach((message, index) => {
    tl.set(el.status, { textContent: message }, provision + index * 0.4)
  })
  tl.fromTo(el.status, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none' }, provision)
  tl.to(el.status, { opacity: 0, duration: 0.2, ease: 'none' }, provision + 1.2)

  // 5. Reveal. The camera starts turning just before the act begins.
  const reveal = ACTS.reveal
  tl.addLabel('reveal', reveal)
  tl.to(state, { tilt: 0, flat: 1, lockup: 1, duration: 0.8, ease: 'power2.inOut' }, reveal - 0.2)
  tl.to(state, { ringOpacity: 0, duration: 0.5, ease: 'none' }, reveal - 0.2)
  tl.to(state, { dotOpacity: 0, duration: 0.4, ease: 'none' }, reveal + 0.2)
  tl.to(state.lit, { 0: 0.62, 1: 0.62, 2: 0.62, duration: 0.5, ease: 'none' }, reveal + 0.3)
  addWordmark(tl, el, reveal + 0.2, reveal + 0.7)
  el.tagline.forEach((word, index) => {
    const at = reveal + 0.9 + index * 0.2
    tl.fromTo(word, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.2 }, at)
    tl.to(state.lit, { [index]: 1, duration: 0.2, ease: 'none' }, at)
  })

  // 6. Enter
  addDoorway(tl, state, el, ACTS.enter, ACTS.end - ACTS.enter)
  return tl
}

export const SHORT_DURATION = 1.6

/** For returning visitors: the layers lock, the name appears, and they are in. */
export function buildShortTimeline(state: StageState, el: SplashElements): gsap.core.Timeline {
  Object.assign(state, { dotMove: 1, dotOpacity: 0, dotFit: 1, ringOpacity: 0, flat: 1, lockup: 1 })
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'cp' } })
  ;[0, 0.12, 0.24].forEach((at, index) => {
    tl.to(state.build, { [index]: 1, duration: 0.3, ease: 'none' }, at)
    tl.to(state.drop, { [index]: 0, duration: 0.4, ease: 'back.out(1.2)' }, at)
  })
  addWordmark(tl, el, 0.15, 0.5)
  tl.fromTo(el.tagline, { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.06 }, 0.6)
  addDoorway(tl, state, el, 1.1, SHORT_DURATION - 1.1)
  return tl
}
