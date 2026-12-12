import {
  Camera,
  ColorManagement,
  Group,
  LinearSRGBColorSpace,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { createStageState, type Letter, type Point, type Stage, type StageFrame, type View } from '../stage'
import { createCloudLayers } from './cloudLayers'
import { createParticles } from './particles'
import { createRing } from './ring'

// The shaders write the theme's colours directly, so no colour conversion is wanted.
ColorManagement.enabled = false

const CAMERA_DISTANCE = 420
const NEAR = 60
const FAR = 1200
const VIEW_YAW = -16
const VIEW_PITCH = 19
const POINTER_TURN = 6
/** Front of the round opening, in logo units towards the viewer. */
const OPENING_DEPTH = 7.4
const RAD = Math.PI / 180

/** How long to measure before deciding whether the device keeps up. */
const SAMPLE_MS = 400
const SLOW_FRAME_MS = 24

interface Options {
  letters: Letter[]
  view: View
  width: number
  height: number
}

export function createSplashScene(host: HTMLElement, options: Options): Stage {
  const phone = Math.min(options.width, options.height) < 600
  // A new canvas each time: React may mount twice, and a lost context cannot be reused.
  const canvas = document.createElement('canvas')
  canvas.className = 'splash__canvas'

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.outputColorSpace = LinearSRGBColorSpace
  renderer.setClearAlpha(0)
  host.append(canvas)

  let pixelRatio = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2)
  renderer.setPixelRatio(pixelRatio)

  const scene = new Scene()
  const world = new Group()
  scene.add(world)

  const layers = createCloudLayers()
  const ring = createRing()
  const particles = createParticles({ ...options, count: phone ? 2500 : 8000 })
  world.add(layers.group, ring.group, particles.points)

  // A plain camera with its own projection, so that one logo unit at the dot is
  // always exactly "scale" pixels. This is what lets 3D and HTML line up.
  const camera = new Camera()
  camera.position.z = CAMERA_DISTANCE
  const project = (view: View, width: number, height: number) => {
    const m = camera.projectionMatrix.elements
    m.fill(0)
    m[0] = (2 * view.scale * CAMERA_DISTANCE) / width
    m[5] = (2 * view.scale * CAMERA_DISTANCE) / height
    m[8] = -((view.x / width) * 2 - 1)
    m[9] = -(1 - (view.y / height) * 2)
    m[10] = -(FAR + NEAR) / (FAR - NEAR)
    m[11] = -1
    m[14] = (-2 * FAR * NEAR) / (FAR - NEAR)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }

  const size = new Vector2()
  const dot = new Vector3()
  const corner = new Vector3()
  const ends: [Point, Point] = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]

  const dotOnScreen: Point = { x: 0, y: 0 }
  const toScreen = (point: Vector3, view: View, out: Point) => {
    const depth = (CAMERA_DISTANCE / (CAMERA_DISTANCE - point.z)) * view.scale
    out.x = view.x + point.x * depth
    out.y = view.y - point.y * depth
  }

  let previous = 0
  let measured = 0
  let decided = false
  const frames: number[] = []
  // Measured only while the particles fly. Start-up frames are always slow and say nothing.
  const adapt = (time: number, busy: boolean) => {
    const frame = (time - previous) * 1000
    previous = time
    if (decided || !busy || frame <= 0) return
    frames.push(frame)
    measured += frame
    if (measured < SAMPLE_MS || frames.length < 5) return
    decided = true
    // The middle value, so that one late frame does not lower the quality.
    const typical = frames.sort((a, b) => a - b)[frames.length >> 1]
    if (typical < SLOW_FRAME_MS) return
    pixelRatio = 1
    renderer.setPixelRatio(pixelRatio)
    particles.limit(0.5)
    canvas.dataset.quality = 'reduced'
  }

  const render = ({ state, view, width, height, time, pointer }: StageFrame) => {
    if (size.x !== width || size.y !== height) {
      size.set(width, height)
      renderer.setSize(width, height, false)
    }
    adapt(time, state.gather > 0 && state.gather < 1)
    project(view, width, height)

    const turn = state.tilt * POINTER_TURN
    world.rotation.set(
      (state.tilt * VIEW_PITCH + (pointer.y / height - 0.5) * turn) * RAD,
      (state.tilt * VIEW_YAW + (pointer.x / width - 0.5) * 2 * turn) * RAD,
      0,
    )
    world.updateMatrixWorld()
    dot.set(0, 0, OPENING_DEPTH * state.dotFit * (1 - state.flat)).applyMatrix4(world.matrixWorld)
    toScreen(dot, view, dotOnScreen)
    dot.z -= CAMERA_DISTANCE

    ring.update(state)
    ring.ends.forEach((end, index) => {
      toScreen(corner.copy(end).applyMatrix4(world.matrixWorld), view, ends[index])
    })
    layers.update(state, dot)
    particles.update(state, time, pixelRatio * Math.min(1.4, Math.max(0.75, view.baseScale / 5)), size, pointer)

    renderer.render(scene, camera)
  }

  // Draw everything once before the animation starts. The graphics card prepares its
  // programs now, instead of stopping the animation the first time each part appears.
  render({
    state: {
      ...createStageState(),
      gather: 0.5,
      arcs: 0.5,
      ringOpacity: 1,
      fly: { 0: 0.5, 1: 0.5, 2: 0.5 },
      build: { 0: 0.7, 1: 0.7, 2: 0.7 },
    },
    view: options.view,
    width: options.width,
    height: options.height,
    time: 0,
    pointer: { x: 0, y: 0 },
  })

  return {
    render,
    dot: () => dotOnScreen,
    heads: () => ends,
    dispose() {
      layers.dispose()
      ring.dispose()
      particles.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

