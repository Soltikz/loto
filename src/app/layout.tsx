import type { Metadata, Viewport } from "next";
import { Alfa_Slab_One, Barlow, Oswald } from "next/font/google";
import "./globals.css";
import "./retro.css";
import "./accueil.css";
import "./sombre.css";
import "./mouvement.css";
import { THEME_SCRIPT } from "@/lib/theme";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Footer } from "@/components/Footer";
import { VerifyEmailBanner } from "@/components/VerifyEmailBanner";
import { GeoOnArrival } from "@/components/NearMe";

// Polices du thème « affiche de loto » : titres, sous-titres et boutons, texte.
const alfa = Alfa_Slab_One({ variable: "--font-alfa", weight: "400", subsets: ["latin"] });
const oswald = Oswald({ variable: "--font-oswald", subsets: ["latin"] });
const barlow = Barlow({ variable: "--font-barlow", weight: ["400", "500", "600", "700"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "LotoAvis — Agenda des lotos & avis sur les organisateurs", template: "%s · LotoAvis" },
  description:
    "Trouvez les prochains lotos près de chez vous, consultez la réputation des organisateurs et notez les lotos auxquels vous avez participé.",
};

export const viewport: Viewport = {
  themeColor: "#FBF0DA",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme est posé par le script avant l'affichage : React ne doit pas s'en étonner.
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={`${alfa.variable} ${oswald.variable} ${barlow.variable} min-h-dvh font-sans antialiased`}>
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
