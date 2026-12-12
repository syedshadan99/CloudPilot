import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { MARK_VIEWBOX, NODE, WORDMARK, WORDMARK_VIEWBOX } from '../../components/brand/logoPaths'
import { RulesWall } from './RulesWall'
import {
  clamp,
  computeView,
  createStageState,
  mix,
  RING_RADIUS,
  RING_ROLL,
  smooth,
  type Box,
  type Letter,
  type Point,
  type Stage,
} from './stage'
import { createSvgStage } from './SplashLite'
import { ACTS, buildFullTimeline, buildShortTimeline, type SplashElements } from './splashTimeline'

gsap.registerPlugin(useGSAP)

const SENTENCE = ['I need a server', 'for a small website', 'for 30 days']

/** Each specification grows out of a word the customer actually wrote. */
const SPECS = [
  { text: '2 vCPU', from: 'server' },
  { text: '4 GB RAM', from: 'small' },
  { text: '50 GB SSD', from: 'website' },
  { text: 'Linux', from: 'server' },
]

const TAGLINE = ['Negotiate.', 'Provision.', 'Scale.']

/** The waiting ring: the same tilted orbit as in the story. */
const ORBIT = { cx: NODE.x, cy: NODE.y, rx: RING_RADIUS, ry: 21, pathLength: 100 }

const SCENE_WAIT_MS = 1200
const PAGE_WAIT_MS = 6000
const STEADY_FRAME_MS = 30
const STEADY_FRAMES = 4
const SETTLE_LIMIT_MS = 600
const CONFIRM_SECONDS = 0.6
const MAGNET_SPEC_PX = 12
const MAGNET_SKIP_PX = 6

type SceneModule = typeof import('./scene/createSplashScene')
type Plan = { scene: SceneModule | null }

interface Props {
  mode: 'full' | 'lite' | 'short'
  ready: boolean
  pageRef: RefObject<HTMLDivElement | null>
  onDone: () => void
}

const wait = (ms: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))

/** Position inside the splash, ignoring any running transform. */
function layoutBox(element: HTMLElement, root: HTMLElement): Box {
  let x = 0
  let y = 0
  let node: HTMLElement | null = element
  while (node && node !== root) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y, width: element.offsetWidth, height: element.offsetHeight }
}

const middle = (box: Box): Point => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 })

export default function SplashScreen({ mode, ready, pageRef, onDone }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const readyRef = useRef(ready)
  const resumeRef = useRef<(() => void) | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)

  // Decide between the 3D scene and the light one before anything moves.
  useEffect(() => {
    let cancelled = false
    const fonts = Promise.race([
      Promise.all([
        document.fonts.load('700 48px "Space Grotesk Variable"'),
        document.fonts.load('500 20px "DM Sans Variable"'),
      ]).catch(() => null),
      wait(SCENE_WAIT_MS),
    ])
    // "?splash=full" is used for presentations, so it waits longer rather than falling back.
    const forced = new URLSearchParams(window.location.search).get('splash') === 'full'
    const scene: Promise<SceneModule | null> =
      mode === 'full'
        ? Promise.race([
            import('./scene/createSplashScene').catch(() => null),
            wait(forced ? SCENE_WAIT_MS * 8 : SCENE_WAIT_MS),
          ])
        : Promise.resolve(null)
    void Promise.all([scene, fonts]).then(([loaded]) => {
      if (!cancelled) setPlan({ scene: loaded })
    })
    return () => {
      cancelled = true
    }
  }, [mode])

  useEffect(() => {
    readyRef.current = ready
    if (ready) resumeRef.current?.()
  }, [ready])

  useGSAP(
    () => {
      const root = rootRef.current
      const host = stageRef.current
      const splash = root?.parentElement
      if (!plan || !root || !host || !splash) return

      const all = <T extends Element>(selector: string) => [...root.querySelectorAll<T>(selector)]
      const one = <T extends Element>(selector: string) => root.querySelector<T>(selector)!

      const words = all<HTMLElement>('.splash__word')
      const specs = all<HTMLElement>('.splash__spec')
      const labels = all<HTMLElement>('.splash__label')
      const dot = one<HTMLElement>('.splash__dot')
      const glow = one<HTMLElement>('.splash__glow')
      const stop = one<HTMLElement>('.splash__stop')
      const slotElement = one<HTMLElement>('.splash__slot')
      const skip = splash.querySelector<HTMLElement>('.splash__skip')

      const state = createStageState()
      const wordBoxes = words.map((word) => layoutBox(word, root))
      const textLeft = Math.min(...wordBoxes.map((box) => box.x))
      const textWidth = Math.max(1, root.clientWidth - textLeft * 2)
      const elements: SplashElements = {
        words,
        wordPositions: wordBoxes.map((box) => clamp((box.x - textLeft) / textWidth)),
        specs,
        labels: one('.splash__labels'),
        rules: one('.splash__rules'),
        deal: one('.splash__deal'),
        discount: one('.splash__percent'),
        status: one('.splash__status'),
        letters: all('.splash__wordmark path'),
        tagline: all('.splash__tagline span'),
        page: pageRef.current,
      }

      // Everything that depends on the size of the screen is measured here and
      // applied every frame, so turning a phone mid-animation is safe.
      let width = 0
      let height = 0
      let slot: Box = { x: 0, y: 0, width: 1, height: 1 }
      let stopBox = slot
      let sources: Point[] = []
      let homes: Point[] = []
      let labelWidths: number[] = []
      const measure = () => {
        width = root.clientWidth
        height = root.clientHeight
        slot = layoutBox(slotElement, root)
        stopBox = layoutBox(stop, root)
        labelWidths = labels.map((label) => label.offsetWidth)
        homes = specs.map((spec) => ({ x: spec.offsetLeft, y: spec.offsetTop }))
        sources = specs.map((spec) => {
          const word = words.find((item) => item.textContent === spec.dataset.from)
          return word ? middle(layoutBox(word, root)) : { x: width / 2, y: height / 2 }
        })
      }
      measure()

      const readLetters = (): Letter[] =>
        words.map((word) => {
          const style = getComputedStyle(word)
          const box = layoutBox(word, root)
          const pen = document.createElement('canvas').getContext('2d')!
          const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
          pen.font = font
          const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText('x')
          return {
            text: word.textContent ?? '',
            font,
            letterSpacing: style.letterSpacing,
            x: box.x,
            y: box.y + (box.height - (up + down)) / 2 + up,
          }
        })

      let stage: Stage | null = null
      if (plan.scene) {
        try {
          stage = plan.scene.createSplashScene(host, {
            letters: readLetters(),
            view: computeView(state, width, height, slot),
            width,
            height,
          })
        } catch (error) {
          console.warn('CloudPilot splash: 3D is not available, using the light version.', error)
        }
      }
      stage ??= createSvgStage(host)

      const timeline =
        mode === 'short' ? buildShortTimeline(state, elements) : buildFullTimeline(state, elements)

      // Pointer, smoothed. Until the visitor moves, the light wanders by itself.
      const pointer: Point = { x: width * 0.7, y: height * 0.35 }
      const target: Point = { ...pointer }
      let guided = false
      const onMove = (event: PointerEvent) => {
        guided = true
        target.x = event.clientX
        target.y = event.clientY
      }
      const onRelease = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') guided = false
      }

      const attract = (element: HTMLElement, centre: Point, reach: number, strength: number) => {
        const dx = pointer.x - centre.x
        const dy = pointer.y - centre.y
        const distance = Math.hypot(dx, dy)
        const pull = guided && distance > 1 ? smooth(reach, 0, distance) * strength : 0
        element.style.translate = pull ? `${(dx / distance) * pull}px ${(dy / distance) * pull}px` : 'none'
      }

      const draw = (time: number, deltaMs = 16) => {
        if (!guided) {
          target.x = width * (0.5 + 0.28 * Math.cos(time * 0.9))
          target.y = height * (0.42 + 0.2 * Math.sin(time * 1.3))
        }
        const follow = 1 - Math.exp(-deltaMs / 90)
        pointer.x += (target.x - pointer.x) * follow
        pointer.y += (target.y - pointer.y) * follow

        const view = computeView(state, width, height, slot)
        stage.render({ state, view, width, height, time, pointer })

        // The dot: full stop, then AI, then the opening in the logo.
        const from = middle(stopBox)
        const size = mix(mix(stopBox.width, clamp(view.baseScale * 5, 12, 26), state.dotMove), view.baseScale * 5.6, state.dotFit)
        const centre = stage.dot()
        const x = mix(from.x, centre.x, state.dotMove)
        const y = mix(from.y, centre.y, state.dotMove)
        dot.style.transform = `translate(${x}px, ${y}px) scale(${(size * (1 + state.pulse * 0.5)) / 100})`
        dot.style.opacity = String(state.dotOpacity)
        glow.style.transform = `translate(${x}px, ${y}px) scale(${(size * (9 + state.pulse * 12)) / 400})`
        glow.style.opacity = String((1 - state.zoom) * mix(state.dotOpacity, 0.5, state.flat) * 0.8)

        specs.forEach((spec, index) => {
          const px = mix(mix(sources[index].x, homes[index].x, state.specs), view.x, state.specsIn)
          const py = mix(mix(sources[index].y, homes[index].y, state.specs), view.y, state.specsIn)
          const scale = 1 - state.specsIn * 0.85
          spec.style.transform = `translate(${px - homes[index].x}px, ${py - homes[index].y}px) translate(-50%, -50%) scale(${scale})`
          spec.style.filter = state.specsIn > 0.3 ? `opacity(${1 - smooth(0.3, 0.9, state.specsIn)})` : 'none'
          attract(spec, { x: px, y: py }, 320, MAGNET_SPEC_PX * state.specs)
        })
        if (skip) attract(skip, middle(layoutBox(skip, splash)), 160, MAGNET_SKIP_PX)

        stage.heads().forEach((head, index) => {
          const labelWidth = labelWidths[index]
          const left = index ? head.x + 18 : head.x - 18 - labelWidth
          labels[index].style.transform = `translate(${clamp(left, 12, width - labelWidth - 12)}px, ${head.y + 20}px)`
        })

        root.style.setProperty('--light-x', `${pointer.x}px`)
        root.style.setProperty('--light-y', `${pointer.y}px`)

        // The doorway: a round hole through the whole splash, exactly where the logo's opening is.
        const hole =
          state.zoom > 0
            ? `radial-gradient(circle at ${view.x}px ${view.y}px, transparent ${view.opening - 0.75}px, #000 ${view.opening + 0.75}px)`
            : ''
        splash.style.maskImage = hole
        splash.style.setProperty('-webkit-mask-image', hole)
      }

      const started = gsap.ticker.time
      const tick = (time: number, deltaMs: number) => draw(time - started, deltaMs)
      gsap.ticker.add(tick)

      // If the first page is still loading, the logo waits with a turning ring.
      const waiting = one<HTMLElement>('.splash__waiting')
      let giveUp = 0
      timeline.addPause('enter', () => {
        const resume = () => {
          window.clearTimeout(giveUp)
          resumeRef.current = null
          waiting.hidden = true
          timeline.play()
        }
        if (readyRef.current) return resume()
        waiting.hidden = false
        resumeRef.current = resume
        giveUp = window.setTimeout(resume, PAGE_WAIT_MS)
      })
      timeline.eventCallback('onComplete', onDone)

      // A click means "confirm the deal". After that, it means "let me in".
      let hurrying = false
      const onClick = (event: MouseEvent) => {
        if ((event.target as Element).closest('.splash__skip') || hurrying || mode === 'short') return
        const now = timeline.time()
        if (now >= ACTS.enter) return
        hurrying = true
        const agreed = now >= ACTS.provision
        timeline.pause()
        timeline.tweenTo(agreed ? ACTS.enter - 0.001 : ACTS.provision, {
          duration: agreed ? 0.4 : CONFIRM_SECONDS,
          ease: 'power1.inOut',
          onComplete: () => {
            hurrying = false
            timeline.play()
          },
        })
      }

      splash.addEventListener('click', onClick)
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onRelease)
      window.addEventListener('pointercancel', onRelease)
      window.addEventListener('resize', measure)
      if (import.meta.env.DEV) Object.assign(window, { __splash: { timeline, state, draw } })

      draw(0)
      root.classList.add('splash__content--started')

      // Browsers are busy for a moment after loading. Start once frames arrive steadily.
      const loadedAt = performance.now()
      let lastFrame = loadedAt
      let steady = 0
      let settling = 0
      const settle = (now: number) => {
        steady = now - lastFrame < STEADY_FRAME_MS ? steady + 1 : 0
        lastFrame = now
        if (steady < STEADY_FRAMES && now - loadedAt < SETTLE_LIMIT_MS) {
          settling = requestAnimationFrame(settle)
        } else if (!hurrying) {
          timeline.play()
        }
      }
      settling = requestAnimationFrame(settle)

      return () => {
        cancelAnimationFrame(settling)
        window.clearTimeout(giveUp)
        resumeRef.current = null
        gsap.ticker.remove(tick)
        splash.removeEventListener('click', onClick)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onRelease)
        window.removeEventListener('pointercancel', onRelease)
        window.removeEventListener('resize', measure)
        splash.style.maskImage = ''
        splash.style.removeProperty('-webkit-mask-image')
        if (elements.page) gsap.set(elements.page, { clearProps: 'all' })
        stage.dispose()
      }
    },
    { dependencies: [plan, mode, onDone], revertOnUpdate: true },
  )

  return (
    <div ref={rootRef} className="splash__content" aria-hidden="true">
      <RulesWall />
      <div className="splash__glow" />
      <div ref={stageRef} className="splash__stage" />
      <div className="splash__dot" />

      <div className="splash__sentence">
        {SENTENCE.map((line, index) => (
          <div key={line}>
            {line.split(' ').map((word, position) => (
              <span key={position}>
                {position > 0 && ' '}
                <span className="splash__word">{word}</span>
              </span>
            ))}
            {index === SENTENCE.length - 1 && <span className="splash__stop" />}
          </div>
        ))}
      </div>

      {SPECS.map((spec, index) => (
        <div
          key={spec.text}
          className={`splash__spec splash__spec--${index + 1}`}
          data-spec={spec.text}
          data-from={spec.from}
        >
          {spec.from}
        </div>
      ))}

      <div className="splash__labels">
        <span className="splash__label">Customer</span>
        <span className="splash__label splash__label--provider">Provider</span>
      </div>

      <div className="splash__deal">
        <span className="splash__percent">0%</span>
        <span>discount, within the 15% limit</span>
      </div>
      <div className="splash__status" />

      <div className="splash__lockup">
        <div className="splash__slot">
          <div className="splash__waiting" hidden>
            <svg viewBox={Object.values(MARK_VIEWBOX).join(' ')}>
              <clipPath id="splash-orbit-front">
                <rect x={NODE.x - 80} y={NODE.y} width="160" height="40" />
              </clipPath>
              <g transform={`rotate(${(-RING_ROLL * 180) / Math.PI} ${NODE.x} ${NODE.y})`}>
                {/* The green line leaves a gap, so the orbit reads as passing in front of the cloud. */}
                <g clipPath="url(#splash-orbit-front)">
                  <ellipse className="splash__orbit splash__orbit--gap" {...ORBIT} />
                </g>
                <ellipse className="splash__orbit" {...ORBIT} />
              </g>
            </svg>
          </div>
        </div>
        <div className="splash__name">
          <svg className="splash__wordmark" viewBox={WORDMARK_VIEWBOX}>
            {WORDMARK.map((d, index) => (
              <path key={index} d={d} />
            ))}
          </svg>
          <p className="splash__tagline">
            {TAGLINE.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </p>
        </div>
      </div>
    </div>
  )
}
