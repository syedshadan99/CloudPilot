import { MARK_VIEWBOX, NODE } from '../../components/brand/logoPaths'

/** One number per layer. Not an array, because GSAP reads an array as a list of targets. */
export type PerLayer = Record<number, number>

/**
 * Every number the animation can change. GSAP only ever touches this object and
 * a few text elements; both stages (Three.js and SVG) draw whatever it says.
 * That is why the full and the light version can share one timeline.
 */
export interface StageState {
  /** 0: the dot is the full stop of the sentence. 1: it is the centre of the scene. */
  dotMove: number
  dotOpacity: number
  /** 0: full-size dot. 1: small enough to sit inside the logo's round opening. */
  dotFit: number
  pulse: number
  /** Letters falling into orbit. */
  gather: number
  /** Specifications: 0 at the word they came from, 1 at their own place. */
  specs: number
  /** Specifications being pulled into the dot. */
  specsIn: number
  /** 0: seen from the front. 1: seen in 3D. */
  tilt: number
  /** The two arcs travelling towards each other. */
  arcs: number
  /** The two arcs becoming one ring. */
  merged: number
  /** The front of the ring handing over to the arrow. */
  frontCut: number
  ringOpacity: number
  /** Per layer (negotiate, provision, scale): particles flying in, then the solid layer forming. */
  fly: PerLayer
  build: PerLayer
  drop: PerLayer
  lit: PerLayer
  /** 0: solid 3D layers. 1: the flat logo. */
  flat: number
  /** 0: centred scene. 1: in place beside the wordmark. */
  lockup: number
  /** 0: logo. 1: the opening is larger than the screen. */
  zoom: number
}

export function createStageState(): StageState {
  return {
    dotMove: 0,
    dotOpacity: 1,
    dotFit: 0,
    pulse: 0,
    gather: 0,
    specs: 0,
    specsIn: 0,
    tilt: 0,
    arcs: 0,
    merged: 0,
    frontCut: 0,
    ringOpacity: 1,
    fly: { 0: 0, 1: 0, 2: 0 },
    build: { 0: 0, 1: 0, 2: 0 },
    drop: { 0: 1, 1: 1, 2: 1 },
    lit: { 0: 1, 1: 1, 2: 1 },
    flat: 0,
    lockup: 0,
    zoom: 0,
  }
}

export interface Point {
  x: number
  y: number
}

export interface Box extends Point {
  width: number
  height: number
}

/** Where the dot is on screen and how many pixels one logo unit covers. */
export interface View extends Point {
  scale: number
  /** The same without the final zoom, for text that should not grow. */
  baseScale: number
  /** Radius of the round opening in pixels. */
  opening: number
}

export interface StageFrame {
  state: StageState
  view: View
  width: number
  height: number
  /** Seconds since the splash started. */
  time: number
  /** Smoothed pointer position in pixels. */
  pointer: Point
}

export interface Stage {
  render(frame: StageFrame): void
  /** Where the dot belongs on screen. In 3D it sits at the mouth of the opening. */
  dot(): Point
  /** Screen positions of the customer and provider arc ends. */
  heads(): [Point, Point]
  dispose(): void
}

export interface Letter {
  text: string
  font: string
  letterSpacing: string
  /** Left end of the baseline, in pixels. */
  x: number
  y: number
}

export const RING_RADIUS = 66
export const RING_ROLL = (20 * Math.PI) / 180

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount
export const smooth = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low))
  return t * t * (3 - 2 * t)
}

export function computeView(state: StageState, width: number, height: number, slot: Box): View {
  const sceneScale = Math.min(width / 158, height / 147)
  const slotScale = slot.width / MARK_VIEWBOX.width
  const baseScale = sceneScale * Math.pow(slotScale / sceneScale, state.lockup)

  const centre = { x: width / 2, y: height * 0.45 }
  const inSlot = {
    x: slot.x + (NODE.x - MARK_VIEWBOX.x) * slotScale,
    y: slot.y + (NODE.y - MARK_VIEWBOX.y) * slotScale,
  }

  // The opening must end up covering the corners of the screen.
  const finalScale = (Math.hypot(width, height) * 0.56) / NODE.r
  const scale = baseScale * Math.pow(finalScale / baseScale, state.zoom)
  const recentre = smooth(0, 0.7, state.zoom)

  return {
    x: mix(mix(centre.x, inSlot.x, state.lockup), width / 2, recentre),
    y: mix(mix(centre.y, inSlot.y, state.lockup), height / 2, recentre),
    scale,
    baseScale,
    opening: NODE.r * scale,
  }
}
