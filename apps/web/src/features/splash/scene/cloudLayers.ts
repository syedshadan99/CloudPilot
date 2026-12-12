import { ExtrudeGeometry, Group, Mesh, Path, ShaderMaterial, Shape, Vector2, Vector3 } from 'three'
import { LAYER_ORDER, MARK, NODE } from '../../../components/brand/logoPaths'
import { parseRings } from './parseRings'
import { mix, smooth, type StageState } from '../stage'
import { BUTTER, GREEN, SHADE } from './palette'

const DEPTH = 13
/** Must stay below half the distance between the opening and the edge of its layer (0.9). */
const BEVEL = 0.38
/** How far above its place a layer starts, in logo units. */
export const DROP_HEIGHT = 24

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vLocal;
  varying vec3 vView;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vLocal = position;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vView = view.xyz;
    gl_Position = projectionMatrix * view;
  }
`

// Two soft lights plus the glow of the dot. "uFlat" fades all shading away, so the
// last 3D frame and the flat logo have exactly the same colour.
const fragmentShader = /* glsl */ `
  uniform vec3 uButter;
  uniform vec3 uShade;
  uniform vec3 uGreen;
  uniform vec3 uDot;
  uniform vec2 uAxis;
  uniform vec2 uRange;
  uniform float uReveal;
  uniform float uFlat;
  uniform float uLit;
  uniform float uPulse;
  varying vec3 vNormal;
  varying vec3 vLocal;
  varying vec3 vView;

  float hash(vec3 p) {
    return fract(sin(dot(floor(p * 1.6), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  }

  void main() {
    float along = (dot(vLocal.xy, uAxis) - uRange.x) / (uRange.y - uRange.x);
    float edge = uReveal * 1.3 - along - hash(vLocal) * 0.22;
    if (edge < 0.0) discard;

    vec3 n = normalize(vNormal);
    vec3 toEye = normalize(-vView);
    float key = max(0.0, dot(n, normalize(vec3(-0.3, 0.6, 0.78))));
    float fill = max(0.0, dot(n, normalize(vec3(0.7, 0.1, 0.5))));
    float light = 0.2 + key * 0.72 + fill * 0.16;
    light = mix(light, 1.0, smoothstep(0.6, 0.9, n.z) * 0.88);
    vec3 solid = mix(uShade, uButter, clamp(light, 0.0, 1.0));

    vec3 toDot = uDot - vView;
    float near = exp(-dot(toDot, toDot) / 420.0);
    solid += uButter * near * (0.16 + uPulse * 0.4);

    float shine = pow(max(0.0, dot(reflect(-toEye, n), normalize(vec3(-0.25, 0.8, 0.5)))), 28.0);
    solid += vec3(shine * 0.22);

    // A bright line where the layer is still forming.
    solid = mix(solid, vec3(1.0, 0.985, 0.93), (1.0 - smoothstep(0.0, 0.09, edge)) * step(uReveal, 0.999));

    vec3 plain = mix(uGreen, uButter, mix(0.45, 1.0, uLit));
    gl_FragColor = vec4(mix(min(solid, vec3(1.0)), plain, uFlat), 1.0);
  }
`

const toVectors = (ring: [number, number][]) => ring.map(([x, y]) => new Vector2(x - NODE.x, NODE.y - y))

export function createCloudLayers() {
  const group = new Group()

  const layers = LAYER_ORDER.map((name) => {
    const [outline, ...holes] = parseRings(MARK[name]).map(toVectors)
    const shape = new Shape(outline)
    shape.holes = holes.map((hole) => new Path(hole))
    const geometry = new ExtrudeGeometry(shape, {
      depth: DEPTH,
      bevelEnabled: true,
      bevelSize: BEVEL,
      bevelThickness: BEVEL,
      bevelOffset: -BEVEL,
      bevelSegments: 3,
      curveSegments: 1,
    })
    geometry.translate(0, 0, -DEPTH / 2)

    // The arrow grows from left to right, out of the ring. The others grow upwards.
    const axis = name === 'provision' ? new Vector2(1, 0) : new Vector2(0, 1)
    const reach = outline.map((point) => point.dot(axis))
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uButter: { value: new Vector3(...BUTTER) },
        uShade: { value: new Vector3(...SHADE) },
        uGreen: { value: new Vector3(...GREEN) },
        uDot: { value: new Vector3() },
        uAxis: { value: axis },
        uRange: { value: new Vector2(Math.min(...reach), Math.max(...reach)) },
        uReveal: { value: 0 },
        uFlat: { value: 0 },
        uLit: { value: 1 },
        uPulse: { value: 0 },
      },
    })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    group.add(mesh)
    return { mesh, material, geometry }
  })

  return {
    group,
    update(state: StageState, dot: Vector3) {
      layers.forEach(({ mesh, material }, index) => {
        const reveal = smooth(0.2, 0.95, state.build[index])
        mesh.visible = reveal > 0
        mesh.position.y = state.drop[index] * DROP_HEIGHT
        mesh.scale.z = mix(1, 0.01, state.flat)
        material.uniforms.uReveal.value = reveal
        material.uniforms.uFlat.value = state.flat
        material.uniforms.uLit.value = state.lit[index]
        material.uniforms.uPulse.value = state.pulse
        material.uniforms.uDot.value.copy(dot)
      })
    },
    dispose() {
      for (const { geometry, material } of layers) {
        geometry.dispose()
        material.dispose()
      }
    },
  }
}
