import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Features } from "@/components/home/Features";
import { WhyEscrow } from "@/components/home/WhyEscrow";
import { FAQ } from "@/components/home/FAQ";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <WhyEscrow />
        <FAQ />
      </main>
      <Footer />
    </>
  );
}
