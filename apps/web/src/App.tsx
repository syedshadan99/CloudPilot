import "./entry.css";
import { ChatPage } from "./features/chat/index.js";
import { SplashGate } from './features/splash/SplashGate'
import { LandingPage } from './pages/LandingPage'

export default function App() {
  return (
    <SplashGate>
      <LandingPage />
    </SplashGate>
  )
}

