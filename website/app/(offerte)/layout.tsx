import type { Metadata } from "next";
import { Suspense } from "react";
import { Overpass, Geist_Mono } from "next/font/google";
import "./offerte.css";
import Navbar from "./offerte-app/components/Navbar";
import { CenterToast } from "./offerte-app/components/CenterToast";
import { InmeetBalk } from "./offerte-app/components/InmeetBalk";
import { NavGate } from "./offerte-app/components/NavGate";
import { AssistentGlobaal } from "./offerte-app/components/AssistentGlobaal";
import { Telling } from "./offerte-app/components/Telling";
import { headers } from "next/headers";
import { TaalProvider } from "./offerte-app/components/TaalContext";
import { naarTaal } from "@/offerte/lib/taal";

/* De calculator en Barts beheer (offerte.bartmooi.nl). */
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "BartMooi - Kozijnen op maat",
  description: "Vakmanschap dat het verschil maakt voor jouw woning.",
  robots: { index: false, follow: false },
};

async function Inhoud({ children }: { children: React.ReactNode }) {
  const taal = naarTaal((await headers()).get("x-bm-taal"));
  return (
    <TaalProvider taal={taal}>
      <NavGate>
        <Navbar />
        <InmeetBalk />
      </NavGate>
      <main className="flex-grow">{children}</main>
      <CenterToast />
      <AssistentGlobaal />
      <Telling />
    </TaalProvider>
  );
}

export default function OfferteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" className={`${overpass.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense>
          <Inhoud>{children}</Inhoud>
        </Suspense>
      </body>
    </html>
  );
}
