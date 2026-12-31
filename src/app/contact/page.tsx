import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { EmailCard } from "@/components/contact/EmailCard";
import { EmailNudge } from "@/components/contact/EmailNudge";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { JsonLd } from "@/components/seo/JsonLd";
import { Label } from "@/components/ui/Label";
import { contact, home, profile } from "@/content";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: contact.metaTitle,
  description: contact.metaDescription,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main>
      <JsonLd data={breadcrumbs([{ name: "Contact", path: "/contact" }])} />
      <section className="py-[clamp(40px,6vw,96px)]">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div data-reveal>
              <Label>{contact.eyebrow}</Label>
              <h1 className="mt-2.5 font-display text-[clamp(36px,4vw,64px)] font-bold leading-none tracking-[-0.035em]">
                {home.contact.title}
              </h1>
              <p className="mt-4 max-w-[480px] text-muted">{contact.intro}</p>
            </div>
            <div className="mt-8">
              <EmailCard email={profile.email} />
            </div>
          </div>
          <div className="relative min-w-0">
            <ContactForm
              email={profile.email}
              zones={Intl.supportedValuesOf("timeZone")}
              homeZone={profile.timezone}
            />
          </div>
        </div>
      </section>
      <EmailNudge email={profile.email} />
      <MotionRoot />
    </main>
  );
}
