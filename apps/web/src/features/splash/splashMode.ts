/**
 * full:  nine seconds, Three.js
 * lite:  nine seconds, SVG only, for devices without good 3D
 * short: 1.6 seconds, for people who have seen the full version
 * still: no movement at all
 * none:  straight to the website
 */
export type SplashMode = 'full' | 'lite' | 'short' | 'still' | 'none'

export interface SplashConditions {
  /** The address query, for example "?splash=full". */
  search: string
  seenBefore: boolean
  seenThisSession: boolean
  reducedMotion: boolean
  canRun3D: boolean
}

const MODES: SplashMode[] = ['full', 'lite', 'short', 'still', 'none']

export function chooseSplashMode(conditions: SplashConditions): SplashMode {
  // Someone typed this into the address on purpose, so it wins over everything else.
  const requested = new URLSearchParams(conditions.search).get('splash')
  const forced = MODES.find((mode) => mode === requested)
  if (forced) return forced

  if (conditions.seenThisSession) return 'none'
  if (conditions.reducedMotion) return 'still'
  if (conditions.seenBefore) return 'short'
  return conditions.canRun3D ? 'full' : 'lite'
}

const SEEN_KEY = 'cloudpilot:splash-seen'

// Storage can be blocked by the browser. The splash must still work, so failures
// are treated as "not seen yet".
function read(storage: () => Storage): boolean {
  // The double-click file exists to show the splash, so it plays every time.
  if (import.meta.env.MODE === 'standalone') return false
  try {
    return storage().getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markSplashSeen(): void {
  for (const storage of [() => localStorage, () => sessionStorage]) {
    try {
      storage().setItem(SEEN_KEY, '1')
    } catch {
      // Nothing to do: the splash simply plays again next time.
    }
  }
}

function canRun3D(): boolean {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  if (memory !== undefined && memory <= 2) return false
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return false
  try {
    const gl = document.createElement('canvas').getContext('webgl2', {
      failIfMajorPerformanceCaveat: true,
    })
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return gl !== null
  } catch {
    return false
  }
}

export function readSplashMode(): SplashMode {
  return chooseSplashMode({
    search: window.location.search,
    seenBefore: read(() => localStorage),
    seenThisSession: read(() => sessionStorage),
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    canRun3D: canRun3D(),
  })
}
