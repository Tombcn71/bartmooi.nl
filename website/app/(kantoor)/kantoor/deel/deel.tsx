"use client";
import { useEffect, useState } from "react";
import { CertLijst, type Cert } from "../certificaten";

/** Wat een opdrachtgever ziet via de deellink: alleen de certificaten van de monteurs, niets anders. */
export default function Deel() {
  const [data, setData] = useState<{ certs: Cert[]; monteurs: string[] } | null | "ongeldig">(null);
  useEffect(() => {
    const t = new URLSearchParams(location.search).get("t") ?? "";
    fetch(`/api/kantoor/deel/?t=${encodeURIComponent(t)}`).then(async (r) => setData(r.ok ? await r.json() : "ongeldig")).catch(() => setData("ongeldig"));
  }, []);
  if (data === null) return <main className="grid min-h-dvh place-items-center text-slate-500">…</main>;
  if (data === "ongeldig") return <main className="mx-auto max-w-md p-8 text-center"><h1 className="text-xl font-bold">Deze link is niet geldig</h1><p className="mt-2 text-slate-600">Vraag BartMooi om een nieuwe link.</p></main>;
  const monteurs = data.monteurs.filter((m) => data.certs.some((c) => c.monteur === m));
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 md:p-8">
      <div>
        <p className="text-sm font-semibold text-[#1E5079]">BartMooi B.V.</p>
        <h1 className="text-2xl font-bold">Certificaten van onze monteurs</h1>
        <p className="mt-1 text-sm text-slate-600">Bijgewerkt op {new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })}.</p>
      </div>
      <CertLijst certs={data.certs} monteurs={monteurs} />
    </main>
  );
}
