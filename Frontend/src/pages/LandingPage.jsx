import Navbar from '../components/Navbar'
import HeroSection from '../components/HeroSection'
import AboutSection from '../components/AboutSection'
import HowItWorksSection from '../components/HowItWorksSection'
import TransparencyShowcase from '../components/TransparencyShowcase'
import ResponsibleAISection from '../components/ResponsibleAISection'
import FaqSection from '../components/FaqSection'
import Footer from '../components/Footer'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <HowItWorksSection />
        <TransparencyShowcase />
        <ResponsibleAISection />
        <FaqSection />
      </main>
      <Footer />
    </div>
  )
}
