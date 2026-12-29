import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf8ff",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://deal-radar-sooty.vercel.app"),
  title: "Deal Radar | Real Estate Deal Assistant",
  description:
    "Tells a real estate agent which customer and which listing to work on today to increase the chance of closing the deal.",
  applicationName: "Deal Radar",
  formatDetection: { telephone: false },
  openGraph: {
    title: "Deal Radar | Real Estate Deal Assistant",
    description:
      "Smart deal-closing assistant for real estate agents: priorities and the next step for every deal.",
    type: "website",
    locale: "en_US",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Deal Radar — Today dashboard" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Deal Radar | Real Estate Deal Assistant",
    description: "Know which deal to work on today. Scores, next steps and AI insight for real estate agents.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr">
      <body className={`${inter.className} min-h-screen antialiased`}>
        {children}
      </body>
    </html>
  );
}
