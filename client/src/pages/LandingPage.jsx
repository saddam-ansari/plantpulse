import LandingNavbar from '../components/landing/LandingNavbar'
import HeroSection from '../components/landing/HeroSection'
import FeaturesSection from '../components/landing/FeaturesSection'
import ArchitectureSection from '../components/landing/ArchitectureSection'
import LandingFooter from '../components/landing/LandingFooter'

function LandingPage() {
    return (
        <div className="min-h-screen bg-slate-950">
            <LandingNavbar />
            <main>
                <HeroSection />
                <FeaturesSection />
                <ArchitectureSection />
            </main>
            <LandingFooter />
        </div>
    )
}

export default LandingPage