"use client";
import { useEffect, useState } from "react";
import { Send, X } from "lucide-react";

const CATS = [
  { value: "bug", nl: "Iets werkt niet", pl: "Coś nie działa", vraag: { nl: "Wat deed je en wat ging er mis?", pl: "Co robiłeś i co poszło nie tak?" } },
  { value: "idee", nl: "Idee of wens", pl: "Pomysł lub życzenie", vraag: { nl: "Wat zou je werk makkelijker maken?", pl: "Co ułatwiłoby Ci pracę?" } },
  { value: "prijs", nl: "Klopt niet", pl: "Coś się nie zgadza", vraag: { nl: "Wat klopt er niet, en wat had het moeten zijn?", pl: "Co się nie zgadza i jak powinno być?" } },
  { value: "compliment", nl: "Compliment", pl: "Pochwała", vraag: { nl: "Wat bevalt je aan de app?", pl: "Co Ci się podoba w aplikacji?" } },
] as const;

/** Het tabje "Feedback" aan de rechterkant: gaat direct naar Tom. */
export function FeedbackKnop({ pl }: { pl: boolean }) {
  const t = pl ? "pl" : "nl";
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<(typeof CATS)[number]["value"]>("idee");
  const [bericht, setBericht] = useState("");
  const [bezig, setBezig] = useState(false);
  const [klaar, setKlaar] = useState(false);
  const [fout, setFout] = useState("");
  // Op de telefoon staat Feedback in het menu; dat knopje meldt zich hier.
  useEffect(() => { const f = () => setOpen(true); addEventListener("bm-feedback", f); return () => removeEventListener("bm-feedback", f); }, []);
  const gekozen = CATS.find((c) => c.value === cat) ?? CATS[1];

  async function verstuur() {
    if (!bericht.trim()) return;
    setBezig(true); setFout("");
    try {
      const r = await fetch("/api/kantoor/feedback/" + (location.pathname.startsWith("/team") ? "?als=monteur" : ""), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ categorie: cat, bericht, magReageren: true, pagina: location.hash || location.pathname }) });
      if (!r.ok) throw new Error();
      setKlaar(true); setBericht("");
      setTimeout(() => { setKlaar(false); setOpen(false); }, 2200);
    } catch { setFout(pl ? "Wysyłanie nie powiodło się. Spróbuj ponownie." : "Versturen mislukt, probeer het opnieuw."); }
    setBezig(false);
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="fixed right-0 top-1/2 z-40 hidden md:block -translate-y-1/2 rounded-l-xl bg-[#1E5079] px-1.5 py-3 text-[11px] font-bold tracking-wide text-white shadow-lg [writing-mode:vertical-rl]">{pl ? "Opinia" : "Feedback"}</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div><h3 className="text-lg font-bold">{pl ? "Opinia o aplikacji" : "Feedback over je app"}</h3><p className="text-sm text-slate-500">{pl ? "Trafia bezpośrednio do Toma." : "Gaat direct naar Tom."}</p></div>
              <button onClick={() => setOpen(false)} aria-label="Sluiten" className="p-1 text-slate-500"><X className="size-5" /></button>
            </div>
            {klaar ? <p className="rounded-xl bg-green-50 p-4 font-semibold text-green-800">{pl ? "Dziękujemy! Wysłano." : "Bedankt! Verstuurd."}</p> : (
              <>
                <div className="flex flex-wrap gap-2">
                  {CATS.map((c) => <button key={c.value} onClick={() => setCat(c.value)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${cat === c.value ? "bg-[#1E5079] text-white" : "bg-slate-100 text-slate-700"}`}>{c[t]}</button>)}
                </div>
                <textarea value={bericht} onChange={(e) => setBericht(e.target.value)} rows={4} placeholder={gekozen.vraag[t]} className="w-full rounded-xl border border-slate-300 p-3 text-base" />
                {fout && <p className="text-sm font-semibold text-red-600">{fout}</p>}
                <button disabled={bezig || !bericht.trim()} onClick={verstuur} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E5079] p-3 font-bold text-white disabled:opacity-40"><Send className="size-4" /> {bezig ? "…" : pl ? "Wyślij" : "Versturen"}</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
