import { describe, expect, it } from 'vitest'
import { LAYER_ORDER, MARK, MARK_VIEWBOX, NODE } from '../../components/brand/logoPaths'
import { parseRings } from './scene/parseRings'
import { computeView, createStageState } from './stage'

const slot = { x: 120, y: 200, width: 400, height: 277 }
const screens: [number, number][] = [
  [1280, 720],
  [390, 844],
  [3440, 1440],
]

describe('computeView', () => {
  it('places the opening exactly where the flat logo has it', () => {
    const view = computeView({ ...createStageState(), lockup: 1 }, 1280, 720, slot)
    const scale = slot.width / MARK_VIEWBOX.width
    expect(view.scale).toBeCloseTo(scale)
    expect(view.x).toBeCloseTo(slot.x + (NODE.x - MARK_VIEWBOX.x) * scale)
    expect(view.y).toBeCloseTo(slot.y + (NODE.y - MARK_VIEWBOX.y) * scale)
  })

  it.each(screens)('opens the doorway past every corner of a %i x %i screen', (width, height) => {
    const view = computeView({ ...createStageState(), lockup: 1, zoom: 1 }, width, height, slot)
    const corner = Math.hypot(Math.max(view.x, width - view.x), Math.max(view.y, height - view.y))
    expect(view.opening).toBeGreaterThan(corner)
  })
})

describe('logo data', () => {
  it('has one solid outline per layer and a single opening, in the arrow', () => {
    const holes = LAYER_ORDER.map((name) => parseRings(MARK[name]).length - 1)
    expect(holes).toEqual([0, 1, 0])
  })

  it('has an opening centred on the dot', () => {
    const [, opening] = parseRings(MARK.provision)
    for (const [x, y] of opening) {
      expect(Math.hypot(x - NODE.x, y - NODE.y)).toBeCloseTo(NODE.r, 1)
    }
  })
})
