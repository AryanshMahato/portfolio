import type { Metadata } from "next";
import { ScrollDepth } from "@/components/analytics/ScrollDepth";
import { Bento } from "@/components/home/Bento";
import { ClosingBand } from "@/components/home/ClosingBand";
import { ExperienceSection } from "@/components/home/ExperienceSection";
import { Hero } from "@/components/home/Hero";
import { ProcessSection } from "@/components/home/ProcessSection";
import { SelectedWork } from "@/components/home/SelectedWork";
import { Services } from "@/components/home/Services";
import { StackMarquee } from "@/components/home/StackMarquee";
import { Strip } from "@/components/home/Strip";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { JsonLd } from "@/components/seo/JsonLd";
import { profile } from "@/content";
import { pageMetadata } from "@/lib/metadata";
import { profilePage } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  description: profile.metaDescription,
  path: "/",
  type: "profile",
});

export default function Home() {
  return (
    <main>
      <JsonLd data={profilePage()} />
      <section className="pt-[clamp(48px,7vw,120px)] pb-[clamp(56px,7vw,112px)]">
        <div className="wrap">
          <Hero />
          <Strip />
          <Bento />
        </div>
      </section>
      <SelectedWork />
      <ProcessSection />
      <Services />
      <StackMarquee />
      <ExperienceSection />
      <ClosingBand />
      <ScrollDepth />
      {/* Last child, so the rich tier only mounts once this page has hydrated. */}
      <MotionRoot />
    </main>
  );
}
