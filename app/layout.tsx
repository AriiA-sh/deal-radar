import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic"],
  weight: ["400", "500", "700", "800"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#faf8ff",
};

export const metadata: Metadata = {
  title: "دیل رادار | دستیار بستن معامله",
  description:
    "به مشاور املاک می‌گوید امروز روی کدام مشتری و کدام فایل کار کند تا احتمال بستن معامله بیشتر شود.",
  applicationName: "دیل رادار",
  formatDetection: { telephone: false },
  openGraph: {
    title: "دیل رادار | دستیار بستن معامله",
    description:
      "دستیار هوشمند بستن معامله برای مشاوران املاک؛ اولویت‌ها و قدم بعدی هر معامله.",
    type: "website",
    locale: "fa_IR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body className={`${vazirmatn.className} min-h-screen antialiased`}>
        {children}
      </body>
    </html>
  );
}