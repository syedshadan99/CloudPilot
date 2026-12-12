import type { CSSProperties } from 'react'
import {
  LAYER_ORDER,
  MARK,
  MARK_PLAIN,
  MARK_PROVIDER,
  MARK_SMALL,
  MARK_TINY,
  NODE,
  WORDMARK,
  WORDMARK_VIEWBOX,
  type LayerPaths,
} from './logoPaths'
import './logo.css'

export type LogoVersion = 'full' | 'compact' | 'loading' | 'ai' | 'provider' | 'customer'
export type LogoState = 'idle' | 'processing' | 'provisioning' | 'complete' | 'error'

interface Props {
  /** `customer` is the same drawing as `compact`: it already has the forward arrow. */
  version?: LogoVersion
  /**
   * States are shown by shape, never by colour alone. Put the matching words
   * ("Thinking", "Ready", the error text) next to the logo.
   */
  state?: LogoState
  /** Height of the icon in pixels. Small sizes switch to a simpler drawing. */
  size?: number
  /** 0 to 1. Used by the loading version and the provisioning state. */
  progress?: number
  /** Pass an empty string when nearby text already names the product. */
  title?: string
  className?: string
}

const RING = 2 * Math.PI * 74

const VIEWBOX = {
  mark: '4 6 124 86',
  small: '4 6 124 86',
  tiny: '8 -2 106 106',
  ring: '-14 -28 156 156',
  orbit: '-20 -10 168 116',
}

function pickPaths(version: LogoVersion, size: number): { paths: LayerPaths; box: string } {
  if (version === 'provider') return { paths: MARK_PROVIDER, box: VIEWBOX.mark }
  if (size <= 24) return { paths: MARK_TINY, box: VIEWBOX.tiny }
  if (size <= 48) return { paths: MARK_SMALL, box: VIEWBOX.small }
  return { paths: MARK, box: VIEWBOX.mark }
}

export function CloudPilotLogo({
  version = 'compact',
  state = 'idle',
  size = 32,
  progress = 0,
  title = 'CloudPilot',
  className = '',
}: Props) {
  const amount = Math.min(1, Math.max(0, progress))
  const orbit = version === 'ai' || state === 'processing'
  const ring = !orbit && (version === 'loading' || state === 'provisioning' || state === 'error')

  let { paths, box } = pickPaths(version, size)
  if (orbit) {
    paths = MARK_PLAIN
    box = VIEWBOX.orbit
  } else if (ring) {
    box = VIEWBOX.ring
  }

  // In the error state the ring stops and stays open: the agreement is broken.
  const ringLength = state === 'error' ? 0.8 : amount

  return (
    <span
      className={`cp-logo cp-logo--${state} ${className}`.trim()}
      style={{ '--logo-size': `${size}px` } as CSSProperties}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <svg className="cp-logo__icon" viewBox={box} aria-hidden="true">
        {ring && (
          <g className="cp-logo__ring" fill="none" strokeWidth="5">
            {state !== 'error' && <circle className="cp-logo__track" cx="64" cy="50" r="74" />}
            <circle
              cx="64"
              cy="50"
              r="74"
              stroke="currentColor"
              strokeLinecap="round"
              strokeDasharray={`${RING * ringLength} ${RING}`}
              transform="rotate(-90 64 50)"
            />
          </g>
        )}
        {orbit && (
          <g transform="rotate(-24 62 52)">
            <ellipse className="cp-logo__track" cx="62" cy="52" rx="76" ry="24" fill="none" strokeWidth="2.6" />
            <ellipse
              className="cp-logo__satellites"
              cx="62"
              cy="52"
              rx="76"
              ry="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="0.01 27 0.01 41 0.01 31.97"
            />
          </g>
        )}
        {LAYER_ORDER.map((name, index) => (
          <path
            key={name}
            className={
              state === 'provisioning' && amount < (index + 1) / LAYER_ORDER.length
                ? 'cp-logo__layer cp-logo__layer--waiting'
                : 'cp-logo__layer'
            }
            d={paths[name]}
            fill="currentColor"
            fillRule="evenodd"
          />
        ))}
        {orbit && (
          <g className="cp-logo__node">
            <circle className="cp-logo__gap" cx={NODE.x} cy={NODE.y} r="7.2" />
            <circle className="cp-logo__dot" cx={NODE.x} cy={NODE.y} r="4" fill="currentColor" />
          </g>
        )}
      </svg>
      {version === 'full' && (
        <svg className="cp-logo__word" viewBox={WORDMARK_VIEWBOX} fill="currentColor" aria-hidden="true">
          {WORDMARK.map((d, index) => (
            <path key={index} d={d} />
          ))}
        </svg>
      )}
    </span>
  )
}
