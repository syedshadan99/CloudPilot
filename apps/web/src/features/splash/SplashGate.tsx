import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { markSplashSeen, readSplashMode } from './splashMode'
import { SplashStill } from './SplashStill'
import './splash.css'

// GSAP and Three.js are only downloaded when an animated version will play.
const SplashScreen = lazy(() => import('./SplashScreen'))

const SKIP_FADE_MS = 300

interface Props {
  children: ReactNode
  /** Set to false while the first page is still loading. The logo waits, at most six seconds. */
  ready?: boolean
}

/** Decides which splash to play, keeps Skip available, and hands over to the page. */
export function SplashGate({ children, ready = true }: Props) {
  const [mode] = useState(readSplashMode)
  const [phase, setPhase] = useState<'playing' | 'leaving' | 'done'>(mode === 'none' ? 'done' : 'playing')
  const pageRef = useRef<HTMLDivElement>(null)
  const active = phase !== 'done'

  // Screen readers announce text that appears in a status area, not text that was always there.
  const [announcement, setAnnouncement] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement('CloudPilot. Negotiate. Provision. Scale.'), 150)
    return () => clearTimeout(timer)
  }, [])

  const finish = useCallback(() => setPhase('done'), [])
  const skip = useCallback(() => setPhase((now) => (now === 'playing' ? 'leaving' : now)), [])

  useEffect(() => {
    if (phase !== 'leaving') return
    const timer = setTimeout(finish, SKIP_FADE_MS)
    return () => clearTimeout(timer)
  }, [phase, finish])

  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') skip()
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [active, skip])

  useEffect(() => {
    if (phase !== 'done' || mode === 'none') return
    markSplashSeen()
    pageRef.current?.querySelector<HTMLElement>('#main')?.focus({ preventScroll: true })
  }, [phase, mode])

  return (
    <>
      <div ref={pageRef} inert={active}>
        {children}
      </div>
      {active && (
        <div className={`splash splash--${phase}`} role="region" aria-label="Introduction">
          <p className="cp-sr-only" role="status">
            {announcement}
          </p>
          {mode === 'still' ? (
            <SplashStill onDone={skip} />
          ) : (
            <SplashErrorBoundary onError={finish}>
              <Suspense fallback={null}>
                <SplashScreen
                  mode={mode === 'none' ? 'short' : mode}
                  ready={ready}
                  pageRef={pageRef}
                  onDone={finish}
                />
              </Suspense>
            </SplashErrorBoundary>
          )}
          <button type="button" className="splash__skip" onClick={skip}>
            Skip intro
          </button>
        </div>
      )}
    </>
  )
}

/** If the animation fails for any reason, show the website instead. */
class SplashErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
