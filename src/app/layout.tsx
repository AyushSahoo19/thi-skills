import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#104bff",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://thi-skills.com"),
  title: "THI Skills — Visual Skill Roadmap & Course Recommendation Platform",
  description:
    "Master any skill or career role with macro-to-micro visual blueprints, purpose-driven cross-platform course comparisons, phased topic syllabi, segregated resources, and an agentic AI learning copilot.",
  alternates: {
    canonical: "https://thi-skills.com",
  },
  openGraph: {
    type: "website",
    url: "https://thi-skills.com",
    siteName: "THI Skills",
    title: "THI Skills — Any Skill Into Sequenced Mastery",
    description:
      "Phased visual skill blueprints, cross-platform course comparison engine (Coursera, Udemy, YouTube, OCW), Flow Explainer, and Gemini AI Copilot.",
  },
  twitter: {
    card: "summary_large_image",
    title: "THI Skills — Visual Skill Roadmap & Course Recommendation Platform",
    description:
      "Map any skill or career role into phased blueprints, compare courses across platforms, and track mastery in one minimal studio.",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/apple-icon",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen overflow-x-hidden bg-[#eeeff1] text-[#18181b] antialiased">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
