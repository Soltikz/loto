import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Footer } from "@/components/Footer";
import { VerifyEmailBanner } from "@/components/VerifyEmailBanner";
import { GeoOnArrival } from "@/components/NearMe";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "LotoAvis — Agenda des lotos & avis sur les organisateurs", template: "%s · LotoAvis" },
  description:
    "Trouvez les prochains lotos près de chez vous, consultez la réputation des organisateurs et notez les lotos auxquels vous avez participé.",
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className={`${geistSans.variable} min-h-dvh font-sans antialiased`}>
        <Header />
        <VerifyEmailBanner />
        <main className="mx-auto w-full max-w-5xl px-4 pt-4 pb-10">{children}</main>
        <Footer />
        <BottomNav />
        <GeoOnArrival />
      </body>
    </html>
  );
}
