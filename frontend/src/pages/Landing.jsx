import Navbar from "../components/landing/Navbar";
import HeroBackdrop from "../components/landing/HeroBackdrop";
import Hero from "../components/landing/Hero";
import TrustStrip from "../components/landing/TrustStrip";
import Bento from "../components/landing/Bento";
import Steps from "../components/landing/Steps";
import Compare from "../components/landing/Compare";
import Proof from "../components/landing/Proof";
import Faq from "../components/landing/Faq";
import CtaFooter from "../components/landing/CtaFooter";
import FloatingCta from "../components/landing/FloatingCta";

export default function Landing() {
    return (
        <div className="relative isolate bg-page">
            <HeroBackdrop />
            <Navbar />
            <main>
                <Hero />
                <TrustStrip />
                <Bento />
                <Steps />
                <Compare />
                <Proof />
                <Faq />
            </main>
            <CtaFooter />
            <FloatingCta />
        </div>
    );
}