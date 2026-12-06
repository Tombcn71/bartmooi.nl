"use client";
import { useEffect, useState } from "react";
import { Download, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { status, type Cert } from "../certificaten";

/** Wat een opdrachtgever ziet via de deellink: alleen de certificaten van de monteurs, met download. Verder niets. */
const LOGO = "https://offerte.bartmooi.nl/bartmooi-logo-1.png";
const datum = (d: string) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });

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
    <div className="min-h-dvh bg-[#f4f6f8]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center px-4 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="BartMooi" className="h-9 w-auto" />
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 p-4 pb-12">
        <div className="pt-2">
          <h1 className="text-2xl font-bold">Certificaten van onze monteurs</h1>
          <p className="mt-1 text-slate-600">Hier vindt u de diploma&rsquo;s en certificaten van de monteurs die bij u aan het werk zijn. U kunt ze direct downloaden.</p>
        </div>
        {monteurs.length === 0 && <p className="rounded-2xl bg-white p-5 text-slate-500 shadow-sm">Er zijn nog geen certificaten toegevoegd.</p>}
        {monteurs.map((m) => (
          <section key={m} className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <h2 className="flex items-center gap-3 border-b border-slate-100 p-4 text-lg font-bold">
              <span className="grid size-9 place-items-center rounded-full bg-[#1E5079] text-sm font-bold text-white">{m[0]}</span>{m}
            </h2>
            {data.certs.filter((c) => c.monteur === m).map((c) => {
              const st = status(c.verloopt);
              return (
                <div key={c.id} className="flex items-center gap-3 border-b border-slate-100 p-4 last:border-0">
                  <ShieldCheck className="size-6 shrink-0 text-[#1E5079]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.soort}</p>
                    <p className="text-sm text-slate-500">Geldig tot {datum(c.verloopt)}</p>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${st.kleur}`}>{st.tekst}</span>
                  </div>
                  {c.bestand && (
                    <a href={c.bestand} download={c.bestandNaam || `${c.soort}-${m}`} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1E5079] px-3 py-2 text-sm font-bold text-white"><Download className="size-4" /> Download</a>
                  )}
                </div>
              );
            })}
          </section>
        ))}
        <footer className="rounded-2xl border border-slate-100 bg-white p-5 text-sm leading-relaxed text-slate-700 shadow-sm">
          <p className="text-base font-bold text-slate-900">BartMooi B.V.</p>
          <p className="mt-1 flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" />Burgemeester Hovylaan 157, 2552 XB Den Haag</p>
          <p className="flex items-center gap-2"><Phone className="size-4 shrink-0 text-slate-400" /><a href="tel:+31614112324" className="font-semibold text-[#1E5079]">06 14 11 23 24</a></p>
          <p className="flex items-center gap-2"><Mail className="size-4 shrink-0 text-slate-400" /><a href="mailto:info@bartmooi.nl" className="font-semibold text-[#1E5079]">info@bartmooi.nl</a></p>
          <p className="mt-1 text-slate-500">KvK 98506560</p>
        </footer>
      </main>
    </div>
  );
}
