import { useEffect } from 'react'
import { CloudPilotLogo } from '../../components/brand/CloudPilotLogo'

const HOLD_MS = 1200

/** Reduced-motion version: the finished logo, with no movement. */
export function SplashStill({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, HOLD_MS)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div className="splash__still" aria-hidden="true">
      <CloudPilotLogo version="full" size={120} title="" />
      <p className="splash__still-tagline">Negotiate. Provision. Scale.</p>
    </div>
  )
}
