import { CloudPilotLogo } from '../components/brand/CloudPilotLogo'
import './landing.css'

/**
 * Stand-in landing page. It only exists so the splash screen has somewhere to
 * arrive. Replace it with the real page from Module 1 of the architecture.
 */
export function LandingPage() {
  return (
    <main id="main" tabIndex={-1} className="landing cp-inverse">
      <header className="landing__bar">
        <CloudPilotLogo version="full" size={44} />
      </header>
      <section className="landing__hero">
        <h1>Your next cloud environment starts here.</h1>
        <p>Describe the server you need, agree a price and watch it start.</p>
        {/* TODO: link to registration when that page exists. */}
        <a className="cp-button cp-button--large" href="#main">
          Start Negotiating
        </a>
      </section>
    </main>
  )
}
