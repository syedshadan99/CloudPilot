import { Color, Curve, Group, Mesh, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { RING_RADIUS, RING_ROLL, type StageState } from '../stage'
import { BUTTER, MUTED } from './palette'

/** A point on the tilted ring. The angle grows from the far side (-90) to the front (90). */
export function ringPoint(angle: number, radius: number, target = new Vector3()): Vector3 {
  const x = Math.cos(angle) * radius
  return target.set(x * Math.cos(RING_ROLL), x * Math.sin(RING_ROLL), Math.sin(angle) * radius)
}

/** Half of the ring, from the far side to the front, through the left or the right. */
class HalfRing extends Curve<Vector3> {
  private side: -1 | 1

  constructor(side: -1 | 1) {
    super()
    this.side = side
  }

  angle(t: number) {
    return -Math.PI / 2 + this.side * Math.PI * t
  }

  getPoint(t: number, target = new Vector3()) {
    return ringPoint(this.angle(t), RING_RADIUS, target)
  }
}

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vRing;
  varying float vAlong;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vRing = position;
    vAlong = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uProgress;
  uniform float uCut;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vRing;
  varying float vAlong;
  void main() {
    if (vAlong > uProgress) discard;
    // The arrow replaces the front of the ring from left to right.
    float cut = mix(-72.0, 72.0, uCut);
    float gone = step(0.0, vRing.z) * smoothstep(cut + 10.0, cut - 10.0, vRing.x) * step(0.0001, uCut);
    float light = 0.72 + 0.28 * max(0.0, dot(normalize(vNormal), normalize(vec3(-0.2, 0.8, 0.6))));
    float tip = smoothstep(uProgress - 0.12, uProgress, vAlong) * (1.0 - step(0.999, uProgress));
    gl_FragColor = vec4(mix(uColor * light, vec3(1.0, 0.985, 0.93), tip * 0.6), uOpacity * (1.0 - gone));
  }
`

const SEGMENTS = 160

export function createRing() {
  const group = new Group()
  const sphere = new SphereGeometry(2.3, 20, 16)
  const butter = new Color(...BUTTER)
  const muted = new Color(...MUTED)

  const halves = ([-1, 1] as const).map((side) => {
    const curve = new HalfRing(side)
    const geometry = new TubeGeometry(curve, SEGMENTS, 0.95, 10, false)
    const color = (side < 0 ? butter : muted).clone()
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      uniforms: {
        uColor: { value: color },
        uProgress: { value: 0 },
        uCut: { value: 0 },
        uOpacity: { value: 1 },
      },
    })
    const headMaterial = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      uniforms: {
        uColor: { value: color },
        uProgress: { value: 2 },
        uCut: { value: 0 },
        uOpacity: { value: 1 },
      },
    })
    const head = new Mesh(sphere, headMaterial)
    const tube = new Mesh(geometry, material)
    tube.frustumCulled = false
    group.add(tube, head)
    return { curve, geometry, material, headMaterial, head, color }
  })

  return {
    group,
    /** The two arc ends, customer first, in scene coordinates. */
    ends: halves.map(({ head }) => head.position) as [Vector3, Vector3],
    update(state: StageState) {
      const visible = state.arcs > 0.001 && state.ringOpacity > 0.001
      group.visible = visible
      halves.forEach(({ curve, material, headMaterial, head, color }, index) => {
        curve.getPoint(state.arcs, head.position)
        head.visible = state.merged < 1
        headMaterial.uniforms.uOpacity.value = 1 - state.merged
        material.uniforms.uProgress.value = state.arcs
        material.uniforms.uCut.value = state.frontCut
        material.uniforms.uOpacity.value = state.ringOpacity
        if (index === 1) color.copy(muted).lerp(butter, state.merged)
      })
    },
    dispose() {
      sphere.dispose()
      for (const { geometry, material, headMaterial } of halves) {
        geometry.dispose()
        material.dispose()
        headMaterial.dispose()
      }
    },
  }
}
