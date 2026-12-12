import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2, Vector3 } from 'three'
import { LAYER_ORDER, MARK, NODE } from '../../../components/brand/logoPaths'
import { mix, RING_RADIUS, RING_ROLL, type Letter, type StageState, type View } from '../stage'
import { DROP_HEIGHT } from './cloudLayers'
import { BUTTER, LINE, MUTED } from './palette'
import { parseRings, type Ring } from './parseRings'

const vertexShader = /* glsl */ `
  attribute vec4 aOrbit;   // angle, radius, height, speed
  attribute vec3 aTarget;
  attribute float aLayer;  // 0 to 2 for a cloud layer, 3 stays in orbit
  attribute vec4 aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uGather;
  uniform vec3 uFly;
  uniform vec3 uBuild;
  uniform vec3 uDrop;
  uniform float uRing;
  uniform float uPixel;
  uniform float uRoll;
  uniform vec2 uScreen;
  uniform vec2 uPointer;
  varying vec3 vColor;
  varying float vAlpha;

  float ease(float t) {
    return t * t * (3.0 - 2.0 * t);
  }

  void main() {
    // Letters leave from left to right.
    float delay = aSeed.x * 0.5;
    float p = clamp((uGather - delay) / 0.5, 0.0, 1.0);

    float angle = aOrbit.x + uTime * aOrbit.w;
    float x = cos(angle) * aOrbit.y;
    vec3 orbit = vec3(x * cos(uRoll), x * sin(uRoll) + aOrbit.z, sin(angle) * aOrbit.y);

    vec3 swirl = (aSeed.yzw - 0.5) * vec3(46.0, 40.0, 70.0);
    vec3 place = mix(position, orbit, ease(p)) + swirl * sin(p * 3.14159);

    float fly = 0.0;
    float build = 0.0;
    float drop = 0.0;
    if (aLayer < 0.5) { fly = uFly.x; build = uBuild.x; drop = uDrop.x; }
    else if (aLayer < 1.5) { fly = uFly.y; build = uBuild.y; drop = uDrop.y; }
    else if (aLayer < 2.5) { fly = uFly.z; build = uBuild.z; drop = uDrop.z; }
    float b = clamp((fly - aSeed.y * 0.35) / 0.65, 0.0, 1.0);
    vec3 target = aTarget + vec3(0.0, drop * ${DROP_HEIGHT.toFixed(1)}, 0.0);
    place = mix(place, target, ease(b)) + swirl.zxy * sin(b * 3.14159) * 0.28;

    vec4 view = modelViewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * view;

    // Move away from the pointer, then come back.
    vec2 screen = (gl_Position.xy / gl_Position.w * vec2(0.5, -0.5) + 0.5) * uScreen;
    vec2 away = screen - uPointer;
    float reach = uScreen.y * 0.17;
    float push = exp(-dot(away, away) / (reach * reach)) * reach * 0.42 * smoothstep(0.05, 0.4, p) * (1.0 - b);
    screen += normalize(away + 0.001) * push;
    gl_Position.xy = ((screen / uScreen) - 0.5) * vec2(2.0, -2.0) * gl_Position.w;

    float size = mix(1.5, 4.0, aSeed.z * aSeed.z) * (1.0 + 0.35 * sin(uTime * 3.0 + aSeed.w * 40.0));
    gl_PointSize = size * uPixel * 420.0 / -view.z;

    vColor = aColor;
    float settled = smoothstep(0.62, 1.0, build);
    float orbiting = aLayer > 2.5 ? uRing : 1.0 - settled;
    vAlpha = smoothstep(0.0, 0.1, p) * orbiting * mix(0.45, 1.0, aSeed.w);
  }
`

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = vAlpha * smoothstep(0.5, 0.32, d);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`

const bell = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1

/** Random pixels inside the sentence, exactly where the real letters are. */
function sampleLetters(letters: Letter[], width: number, height: number, count: number): [number, number][] {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  for (const letter of letters) {
    pen.font = letter.font
    if ('letterSpacing' in pen) pen.letterSpacing = letter.letterSpacing
    pen.fillText(letter.text, letter.x, letter.y)
  }
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height)
  const filled: number[] = []
  for (let pixel = 0; pixel < canvas.width * canvas.height; pixel++) {
    if (data[pixel * 4 + 3] > 128) filled.push(pixel)
  }
  return Array.from({ length: count }, () => {
    const pixel = filled.length
      ? filled[Math.floor(Math.random() * filled.length)]
      : Math.floor(Math.random() * canvas.width * canvas.height)
    return [pixel % canvas.width, Math.floor(pixel / canvas.width)]
  })
}

function inside(ring: Ring, x: number, y: number): boolean {
  let odd = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd
  }
  return odd
}

function createSampler(path: string) {
  const [outline] = parseRings(path)
  const xs = outline.map(([x]) => x)
  const ys = outline.map(([, y]) => y)
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return (): [number, number] => {
    for (let attempt = 0; attempt < 60; attempt++) {
      const x = mix(left, right, Math.random())
      const y = mix(top, bottom, Math.random())
      if (inside(outline, x, y)) return [x, y]
    }
    return outline[0]
  }
}

export interface ParticleOptions {
  count: number
  letters: Letter[]
  view: View
  width: number
  height: number
}

export function createParticles({ count, letters, view, width, height }: ParticleOptions) {
  const start = new Float32Array(count * 3)
  const orbit = new Float32Array(count * 4)
  const target = new Float32Array(count * 3)
  const layer = new Float32Array(count)
  const seed = new Float32Array(count * 4)
  const color = new Float32Array(count * 3)

  const pixels = sampleLetters(letters, width, height, count)
  const samplers = LAYER_ORDER.map((name) => createSampler(MARK[name]))
  const colors = [BUTTER, BUTTER, BUTTER, MUTED, LINE]
  const firstX = Math.min(...letters.map((letter) => letter.x))
  const spread = Math.max(1, width - firstX * 2)

  for (let i = 0; i < count; i++) {
    const [px, py] = pixels[i]
    start.set([(px - view.x) / view.scale, (view.y - py) / view.scale, 0], i * 3)
    orbit.set(
      [
        Math.random() * Math.PI * 2,
        RING_RADIUS + bell() * 7,
        bell() * 5,
        0.16 + Math.random() * 0.16,
      ],
      i * 4,
    )

    // One in eight keeps orbiting, so the ring never looks empty.
    const index = i % 8 === 0 ? 3 : i % 3
    layer[i] = index
    if (index < 3) {
      const [x, y] = samplers[index]()
      target.set([x - NODE.x, NODE.y - y, (Math.random() - 0.5) * 13], i * 3)
    }

    const along = Math.min(1, Math.max(0, (px - firstX) / spread))
    seed.set([along * 0.8 + Math.random() * 0.2, Math.random(), Math.random(), Math.random()], i * 4)
    color.set(colors[i % colors.length], i * 3)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(start, 3))
  geometry.setAttribute('aOrbit', new BufferAttribute(orbit, 4))
  geometry.setAttribute('aTarget', new BufferAttribute(target, 3))
  geometry.setAttribute('aLayer', new BufferAttribute(layer, 1))
  geometry.setAttribute('aSeed', new BufferAttribute(seed, 4))
  geometry.setAttribute('aColor', new BufferAttribute(color, 3))

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uGather: { value: 0 },
      uFly: { value: new Vector3() },
      uBuild: { value: new Vector3() },
      uDrop: { value: new Vector3(1, 1, 1) },
      uRing: { value: 1 },
      uPixel: { value: 1 },
      uRoll: { value: RING_ROLL },
      uScreen: { value: new Vector2(width, height) },
      uPointer: { value: new Vector2(-9999, -9999) },
    },
  })

  const points = new Points(geometry, material)
  points.frustumCulled = false
  const { uniforms } = material

  return {
    points,
    /** Draw only part of the particles, for devices that cannot keep up. */
    limit(share: number) {
      geometry.setDrawRange(0, Math.floor(count * share))
    },
    update(state: StageState, time: number, pixel: number, screen: Vector2, pointer: { x: number; y: number }) {
      points.visible = state.gather > 0.001 && state.ringOpacity > 0.001
      uniforms.uTime.value = time
      uniforms.uGather.value = state.gather
      uniforms.uFly.value.set(state.fly[0], state.fly[1], state.fly[2])
      uniforms.uBuild.value.set(state.build[0], state.build[1], state.build[2])
      uniforms.uDrop.value.set(state.drop[0], state.drop[1], state.drop[2])
      uniforms.uRing.value = state.ringOpacity
      uniforms.uPixel.value = pixel
      uniforms.uScreen.value.copy(screen)
      uniforms.uPointer.value.set(pointer.x, pointer.y)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
