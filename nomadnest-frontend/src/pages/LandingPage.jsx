import Hero from '../components/Hero'
import MarqueeBanner from '../components/MarqueeBanner'
import HowItWorks from '../components/HowItWorks'
import Features from '../components/Features'
import MatchScore from '../components/MatchScore'
import Safety from '../components/Safety'
import Footer from '../components/Footer'

export default function LandingPage() {
  return (
    <main className="grain-overlay">
      <Hero />
      <MarqueeBanner />
      <HowItWorks />
      <Features />
      <MatchScore />
      <Safety />
      <Footer />
    </main>
  )
}
