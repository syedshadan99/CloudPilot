import { LAYER_ORDER, MARK, NODE } from '../../components/brand/logoPaths'
import { clamp, mix, RING_RADIUS, smooth, type Point, type Stage, type StageFrame } from './stage'

const SVG = 'http://www.w3.org/2000/svg'
const BUTTER = '#ffefb3'
const MUTED = '#c5d8ce'
const RING_TILT = -20
/** How round the ring looks: 1 is a circle, 0 is a line. */
const RING_FLATNESS = 0.34
const DROP = 24

function add<K extends keyof SVGElementTagNameMap>(
  parent: SVGElement,
  tag: K,
  attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG, tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value))
  parent.append(element)
  return element
}

/**
 * The light stage: plain SVG, no 3D and no particles. It is used on weak devices,
 * when the 3D scene is not ready in time, and for the short version.
 */
export function createSvgStage(host: HTMLElement): Stage {
  const svg = document.createElementNS(SVG, 'svg')
  svg.classList.add('splash__canvas')
  host.append(svg)

  const world = add(svg, 'g')
  const ring = add(world, 'g', {
    fill: 'none',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    transform: `rotate(${RING_TILT})`,
  })
  const radiusY = RING_RADIUS * RING_FLATNESS

  // Both arcs start at the far side of the ring and meet at the front.
  const arc = (side: -1 | 1, color: string) => {
    const back = add(ring, 'path', {
      d: `M0 ${-radiusY}A${RING_RADIUS} ${radiusY} 0 0 ${side < 0 ? 0 : 1} ${side * RING_RADIUS} 0`,
      stroke: color,
      pathLength: 1,
      'stroke-dasharray': '1 2',
    })
    const front = add(ring, 'path', {
      d: `M${side * RING_RADIUS} 0A${RING_RADIUS} ${radiusY} 0 0 ${side < 0 ? 0 : 1} 0 ${radiusY}`,
      stroke: color,
      pathLength: 1,
      'stroke-dasharray': '1 2',
    })
    const head = add(ring, 'circle', { r: 2.2, fill: color, stroke: 'none' })
    return { side, back, front, head }
  }
  const arcs = [arc(-1, BUTTER), arc(1, MUTED)]

  const layers = LAYER_ORDER.map((name) =>
    add(world, 'path', { d: MARK[name], fill: BUTTER, 'fill-rule': 'evenodd' }),
  )

  const ends: [Point, Point] = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]

  const dot: Point = { x: 0, y: 0 }

  return {
    render({ state, view }: StageFrame) {
      dot.x = view.x
      dot.y = view.y
      world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.scale})`)

      const visible = state.arcs > 0.001 ? state.ringOpacity : 0
      ring.setAttribute('opacity', String(visible))
      arcs.forEach(({ side, back, front, head }, index) => {
        const backPart = clamp(state.arcs * 2)
        const frontPart = clamp(state.arcs * 2 - 1)
        back.setAttribute('stroke-dashoffset', String(1 - backPart))
        front.setAttribute('stroke-dashoffset', String(1 - frontPart))
        front.setAttribute('opacity', String(frontPart > 0 ? 1 - state.frontCut : 0))
        if (index === 1) {
          const color = state.merged > 0.5 ? BUTTER : MUTED
          back.setAttribute('stroke', color)
          front.setAttribute('stroke', color)
          head.setAttribute('fill', color)
        }

        const angle = -Math.PI / 2 + Math.PI * state.arcs
        const x = side * Math.cos(angle) * RING_RADIUS
        const y = Math.sin(angle) * radiusY
        head.setAttribute('cx', String(x))
        head.setAttribute('cy', String(y))
        head.setAttribute('opacity', String(1 - state.merged))

        const turn = (RING_TILT * Math.PI) / 180
        ends[index].x = view.x + (x * Math.cos(turn) - y * Math.sin(turn)) * view.scale
        ends[index].y = view.y + (x * Math.sin(turn) + y * Math.cos(turn)) * view.scale
      })

      layers.forEach((layer, index) => {
        const shown = smooth(0, 0.6, state.build[index])
        const lift = -state.drop[index] * DROP
        layer.setAttribute('transform', `translate(${-NODE.x} ${-NODE.y + lift})`)
        layer.setAttribute('opacity', String(shown * mix(0.45, 1, state.lit[index])))
      })
    },
    dot: () => dot,
    heads: () => ends,
    dispose: () => svg.remove(),
  }
}
