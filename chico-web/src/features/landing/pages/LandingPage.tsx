import { LandingHeader } from "../components/LandingHeader";
import { HeroSection } from "../components/HeroSection";
import { FeaturesSection } from "../components/FeaturesSection";
import { ArchitectureSection } from "../components/ArchitectureSection";
import { LandingFooter } from "../components/LandingFooter";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <LandingHeader />
      <main>
        <HeroSection />
        <FeaturesSection />
        <ArchitectureSection />
      </main>
      <LandingFooter />
    </div>
  );
}
