import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Inter_Tight } from "next/font/google";
import { Analytics } from "@/components/analytics/Analytics";
import { JsonLd } from "@/components/seo/JsonLd";
import { Footer } from "@/components/shell/Footer";
import { Nav } from "@/components/shell/Nav";
import { profile } from "@/content";
import { pageMetadata, SITE_TITLE } from "@/lib/metadata";
import { siteGraph } from "@/lib/structured-data";
import { HEAD_SCRIPT } from "./head-script";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const { openGraph, twitter } = pageMetadata({
  description: profile.metaDescription,
  path: "/",
});

export const metadata: Metadata = {
  metadataBase: new URL(profile.url),
  title: {
    default: SITE_TITLE,
    template: `%s · ${profile.name}`,
  },
  description: profile.metaDescription,
  // Defaults for pages without their own (the 404 page); every page sets these via pageMetadata.
  openGraph,
  twitter,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${interTight.variable} ${plexSans.variable} ${plexMono.variable} antialiased`}
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static theme bootstrap, no user input */}
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
      </head>
      <body className="min-h-screen">
        <JsonLd data={siteGraph()} />
        <Nav />
        {children}
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
