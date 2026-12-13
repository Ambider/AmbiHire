import Navbar from "../components/layout/Navbar.jsx";
import Footer from "../components/layout/Footer.jsx";
import HeroSection from "../components/landing/HeroSection.jsx";
import TrustStrip from "../components/landing/TrustStrip.jsx";
import AboutSection from "../components/landing/AboutSection.jsx";
import FeaturesSection from "../components/landing/FeaturesSection.jsx";
import HowItWorksSection from "../components/landing/HowItWorksSection.jsx";
import CandidateSection from "../components/landing/CandidateSection.jsx";
import RecruiterSection from "../components/landing/RecruiterSection.jsx";
import AISection from "../components/landing/AISection.jsx";
import BenefitsSection from "../components/landing/BenefitsSection.jsx";
import CTASection from "../components/landing/CTASection.jsx";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function LandingPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <div className="overflow-x-clip font-sans text-ambi-ink">
      <Navbar />
      <main>
        <HeroSection />
        <TrustStrip />
        <AboutSection />
        <FeaturesSection />
        <HowItWorksSection />
        <CandidateSection />
        <RecruiterSection />
        <AISection />
        <BenefitsSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
