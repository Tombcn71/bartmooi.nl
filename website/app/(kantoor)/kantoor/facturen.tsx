"use client";
import { useState } from "react";
import { useMap, zetDoc } from "./db";
import { Check, FileText, Printer, Send, X } from "lucide-react";

/* ---------- ZZP-facturen: de app maakt ze zelf uit de goedgekeurde uren ---------- */
type Regel = { dag: number; klant: string; uren: number; notitie: string };
type Week = { regels: Regel[]; ingestuurd: boolean; goedgekeurd: boolean };
export type Bedrijf = { naam: string; telefoon: string; bedrijf?: string; kvk?: string; btw?: string; iban?: string; tarief?: number };

export type BartGegevens = { bedrijf: string; adres: string; kvk: string; btw: string; iban: string; telefoon: string; email: string };
// De gegevens van BartMooi B.V. zoals op de website en in de offertes. Het btw-nummer en IBAN vult Bart zelf in.
export const BART: BartGegevens = { bedrijf: "BartMooi B.V.", adres: "Burgemeester Hovylaan 157, 2552 XB Den Haag", kvk: "98506560", btw: "", iban: "", telefoon: "06 14 11 23 24", email: "info@bartmooi.nl" };
const LOGO = "https://offerte.bartmooi.nl/bartmooi-logo-1.png";
const regels = (...r: (string | false | undefined)[]) => r.filter(Boolean).join("<br>");
/** Barts eigen bedrijfsgegevens: staan op alle facturen. Bart vult ze zelf in; ze staan in de database. */
export function useBartGegevens() {
  const [map] = useMap<BartGegevens>("instellingen");
  const g = map["bart"];
  if (g) Object.assign(BART, g);
  const zet = (n: BartGegevens) => { Object.assign(BART, n); zetDoc("instellingen", "bart", n); };
  return [{ ...BART }, zet] as const;
}
export const STANDAARD_TARIEF = 45;

export type Factuur = {
  id: string; nummer: string; naam: string; maandag: Date; week: number;
  regels: Regel[]; uren: number; tarief: number; totaal: number; lid?: Bedrijf;
};

const eur = (n: number) => n.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
const uurTekst = (u: number) => { const m = Math.round((u % 1) * 60); return `${Math.floor(u)}u${m ? String(m).padStart(2, "0") : ""}`; };
/** Op facturen: 7,75 uur (zo reken je met uren). */
const uurDec = (u: number) => `${u.toLocaleString("nl-NL", { maximumFractionDigits: 2 })} uur`;
const DAGEN = ["ma", "di", "wo", "do", "vr", "za", "zo"];

function maandagUitSleutel(s: string) {
  const d = new Date(s + "T12:00");
  if (d.getDay() === 0) d.setDate(d.getDate() + 1); // sleutel kan door tijdzone op zondag vallen
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
function weeknummer(m: Date) {
  const d = new Date(Date.UTC(m.getFullYear(), m.getMonth(), m.getDate() + 3));
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round((d.getTime() - jan4.getTime()) / 86400000 / 7 - ((jan4.getUTCDay() + 6) % 7 - 3) / 7);
}

export function maakFacturen(data: Record<string, Week>, leden: Bedrijf[]): Factuur[] {
  return Object.entries(data)
    .filter(([, w]) => w.goedgekeurd && w.regels.length)
    .map(([id, w]) => {
      const [naam, datum] = id.split("|");
      const maandag = maandagUitSleutel(datum);
      const week = weeknummer(maandag);
      const lid = leden.find((l) => l.naam === naam);
      const tarief = lid?.tarief ?? STANDAARD_TARIEF;
      const uren = w.regels.reduce((s, r) => s + r.uren, 0);
      return { id, naam, maandag, week, lid, tarief, uren, regels: w.regels, totaal: uren * tarief, nummer: `${maandag.getFullYear()}-W${String(week).padStart(2, "0")}-${naam.slice(0, 3).toUpperCase()}` };
    })
    .sort((a, b) => b.maandag.getTime() - a.maandag.getTime() || a.naam.localeCompare(b.naam));
}

export const useProjectPrijs = () => useMap<number>("prijzen");
export const useBetaald = () => useMap<boolean>("betaald");

/* ---------- de factuur zelf, ook als pdf (via afdrukken → opslaan als pdf) ---------- */
function factuurHtml(f: Factuur) {
  const l = f.lid;
  const rij = (r: Regel) => {
    const d = new Date(f.maandag); d.setDate(d.getDate() + r.dag);
    return `<tr><td>${DAGEN[r.dag]} ${d.getDate()}-${d.getMonth() + 1}</td><td>${r.klant}</td><td class="r">${uurDec(r.uren)}</td><td class="r">${eur(r.uren * f.tarief)}</td></tr>`;
  };
  return `<!doctype html><html><head><meta charset="utf-8"><title>Factuur ${f.nummer}</title><style>
  body{font-family:system-ui,sans-serif;color:#0f172a;max-width:720px;margin:40px auto;padding:0 24px;font-size:14px}
  h1{color:#1E5079;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:24px}td,th{padding:8px 4px;border-bottom:1px solid #e2e8f0;text-align:left}.r{text-align:right}
  .kop{display:flex;justify-content:space-between;gap:24px;margin-top:24px}.tot td{font-weight:700;border:0}.mute{color:#64748b}
  </style></head><body>
  <img src="${LOGO}" alt="BartMooi" style="height:42px;margin-bottom:12px"><h1>Factuur</h1><div class="mute">Nummer ${f.nummer} · week ${f.week} ${f.maandag.getFullYear()}</div>
  <div class="kop"><div><b>Van</b><br>${l?.bedrijf || f.naam}<br>KvK ${l?.kvk || "-"}<br>Btw ${l?.btw || "-"}<br>IBAN ${l?.iban || "-"}</div>
  <div><b>Aan</b><br>${BART.bedrijf}<br>${BART.adres}${BART.kvk ? `<br>KvK ${BART.kvk}` : ""}${BART.btw ? `<br>Btw ${BART.btw}` : ""}${BART.telefoon ? `<br>${BART.telefoon}` : ""}${BART.email ? `<br>${BART.email}` : ""}</div></div>
  <table><tr><th>Dag</th><th>Project</th><th class="r">Uren</th><th class="r">Bedrag</th></tr>${f.regels.map(rij).join("")}
  <tr class="tot"><td></td><td>Totaal (${eur(f.tarief)} per uur)</td><td class="r">${uurDec(f.uren)}</td><td class="r">${eur(f.totaal)}</td></tr></table>
  <p class="mute">Gemaakt uit de door ${BART.bedrijf} goedgekeurde uren. Graag betalen binnen 14 dagen op ${l?.iban || "het bekende rekeningnummer"} o.v.v. ${f.nummer}.</p>
  <script>onload=()=>print()</script></body></html>`;
}
function openPdf(f: Factuur) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(factuurHtml(f));
  w.document.close();
}

function FactuurVenster({ f, sluit, pl }: { f: Factuur; sluit: () => void; pl?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={sluit}>
      <div className="max-h-[92dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div><h3 className="text-lg font-bold">{pl ? "Faktura" : "Factuur"} {f.nummer}</h3><p className="text-sm text-slate-500">{f.lid?.bedrijf || f.naam} → {BART.bedrijf} · week {f.week}</p></div>
          <button onClick={sluit} aria-label="Sluiten" className="p-1 text-slate-500"><X className="size-5" /></button>
        </div>
        <div className="divide-y divide-slate-100 text-sm">
          {f.regels.map((r, i) => (
            <div key={i} className="flex justify-between gap-3 py-2"><span><b>{DAGEN[r.dag]}</b> {r.klant.split(", ").slice(1).join(", ") || r.klant}</span><span className="shrink-0">{uurDec(r.uren)} · {eur(r.uren * f.tarief)}</span></div>
          ))}
          <div className="flex justify-between py-2 font-bold"><span>{pl ? "Razem" : "Totaal"} ({eur(f.tarief)}/u)</span><span>{eur(f.totaal)}</span></div>
        </div>
        <button onClick={() => openPdf(f)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E5079] p-3 font-bold text-white"><Printer className="size-4" /> {pl ? "Pobierz PDF" : "Download als PDF"}</button>
      </div>
    </div>
  );
}


/* ---------- facturen aan de opdrachtgever: één factuur per project, de vaste projectprijs ---------- */
export type KlantFactuur = {
  id: string; project: string; nummer: string; datum: string; email: string; omschrijving: string;
  excl: number; btw: number; totaal: number; status: "concept" | "verstuurd" | "betaald";
};
const BTW_PERCENTAGE = 21;
export function useKlantFacturen() {
  const [map, zetMap] = useMap<KlantFactuur>("klantfacturen");
  const lijst = Object.values(map).sort((a, b) => a.nummer.localeCompare(b.nummer));
  const zet = (n: KlantFactuur[]) => zetMap(Object.fromEntries(n.map((f) => [f.id, f])));
  return [lijst, zet] as const;
}
const datumLang = (iso: string) => new Date(iso + "T12:00").toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
const STATUS_NAAM = { concept: "Concept", verstuurd: "Verstuurd", betaald: "Betaald", tebetalen: "Te betalen" } as const;
const STATUS_KLEUR = { concept: "bg-slate-100 text-slate-700", verstuurd: "bg-amber-100 text-amber-800", betaald: "bg-green-100 text-green-800", tebetalen: "bg-amber-100 text-amber-800" } as const;

function volgendNummer(lijst: KlantFactuur[]) {
  const jaar = new Date().getFullYear();
  const n = lijst.filter((f) => f.nummer.startsWith(String(jaar))).length + 1;
  return `${jaar}-${String(n).padStart(3, "0")}`;
}

function klantFactuurHtml(f: KlantFactuur) {
  const [klant, ...adres] = f.project.split(", ");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Factuur ${f.nummer}</title><style>
  body{font-family:system-ui,sans-serif;color:#0f172a;max-width:720px;margin:40px auto;padding:0 24px;font-size:14px}
  h1{color:#1E5079;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:24px}td,th{padding:8px 4px;border-bottom:1px solid #e2e8f0;text-align:left}.r{text-align:right}
  .kop{display:flex;justify-content:space-between;gap:24px;margin-top:24px}.mute{color:#64748b}.tot td{font-weight:700;border:0}
  </style></head><body>
  <img src="${LOGO}" alt="BartMooi" style="height:42px;margin-bottom:12px"><h1>Factuur</h1><div class="mute">Nummer ${f.nummer} · ${datumLang(f.datum)}</div>
  <div class="kop"><div><b>Van</b><br>${BART.bedrijf}<br>${BART.adres}${BART.kvk ? `<br>KvK ${BART.kvk}` : ""}${BART.btw ? `<br>Btw ${BART.btw}` : ""}${BART.telefoon ? `<br>${BART.telefoon}` : ""}${BART.email ? `<br>${BART.email}` : ""}</div>
  <div><b>Aan</b><br>${klant}<br>${adres.join(", ")}${f.email ? `<br>${f.email}` : ""}</div></div>
  <table><tr><th>Omschrijving</th><th class="r">Bedrag</th></tr>
  <tr><td>${f.omschrijving || "Werkzaamheden"}<br><span class="mute">${f.project}</span></td><td class="r">${eur(f.excl)}</td></tr>
  <tr><td class="r">Btw ${BTW_PERCENTAGE}%</td><td class="r">${eur(f.btw)}</td></tr>
  <tr class="tot"><td class="r">Totaal</td><td class="r">${eur(f.totaal)}</td></tr></table>
  <p class="mute">Graag betalen binnen 14 dagen${BART.iban ? ` op ${BART.iban}` : ""} o.v.v. ${f.nummer}.</p>
  <script>onload=()=>print()</script></body></html>`;
}
function openKlantPdf(f: KlantFactuur) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(klantFactuurHtml(f));
  w.document.close();
}

function MaakKlantFactuur({ project, prijs, lijst, opslaan, sluit, emailBegin }: { emailBegin?: string; project: string; prijs: number; lijst: KlantFactuur[]; opslaan: (f: KlantFactuur) => void; sluit: () => void }) {
  const [email, setEmail] = useState(emailBegin ?? "");
  const [omschrijving, setOmschrijving] = useState("");
  const btw = Math.round(prijs * BTW_PERCENTAGE) / 100;
  const veld = "mt-1 w-full rounded-xl border border-slate-300 p-3 text-base font-normal";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={sluit}>
      <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div><h3 className="text-lg font-bold">Factuur maken</h3><p className="text-sm text-slate-500">{project}</p></div>
          <button onClick={sluit} aria-label="Sluiten" className="p-1 text-slate-500"><X className="size-5" /></button>
        </div>
        <label className="block text-sm font-semibold">E-mail opdrachtgever<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="naam@voorbeeld.nl" className={veld} /></label>
        <label className="block text-sm font-semibold">Omschrijving<textarea rows={3} value={omschrijving} onChange={(e) => setOmschrijving(e.target.value)} placeholder="Bijv. Vervangen van 4 kunststof kozijnen achterkant" className={veld} /></label>
        <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
          <p className="flex justify-between"><span>Projectprijs (excl. btw)</span><span>{eur(prijs)}</span></p>
          <p className="flex justify-between"><span>Btw {BTW_PERCENTAGE}%</span><span>{eur(btw)}</span></p>
          <p className="flex justify-between font-bold"><span>Totaal</span><span>{eur(prijs + btw)}</span></p>
        </div>
        <button
          onClick={() => opslaan({ id: crypto.randomUUID(), project, nummer: volgendNummer(lijst), datum: new Date().toISOString().slice(0, 10), email: email.trim(), omschrijving: omschrijving.trim(), excl: prijs, btw, totaal: prijs + btw, status: "concept" })}
          className="w-full rounded-xl bg-[#1E5079] py-3 font-bold text-white">Factuur opslaan</button>
      </div>
    </div>
  );
}

function KlantFactuurVenster({ f, zetStatus, sluit }: { f: KlantFactuur; zetStatus: (s: KlantFactuur["status"]) => void; sluit: () => void }) {
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);
  async function verstuur() {
    setBezig(true); setMelding(null);
    try {
      const r = await fetch("/api/kantoor/factuur/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, bart: BART }) });
      const j = (await r.json().catch(() => ({}))) as { fout?: string };
      if (!r.ok) throw new Error(j.fout || "Versturen mislukt.");
      setMelding({ ok: true, tekst: `Verstuurd naar ${f.email}.` });
      if (f.status === "concept") zetStatus("verstuurd");
    } catch (e) {
      setMelding({ ok: false, tekst: e instanceof Error ? e.message : "Versturen mislukt." });
    }
    setBezig(false);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={sluit}>
      <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div><h3 className="text-lg font-bold">Factuur {f.nummer}</h3><p className="text-sm text-slate-500">{f.project} · {datumLang(f.datum)}</p></div>
          <button onClick={sluit} aria-label="Sluiten" className="p-1 text-slate-500"><X className="size-5" /></button>
        </div>
        {f.omschrijving && <p className="text-sm text-slate-700">{f.omschrijving}</p>}
        {f.email && <p className="text-sm text-slate-500">{f.email}</p>}
        <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
          <p className="flex justify-between"><span>Excl. btw</span><span>{eur(f.excl)}</span></p>
          <p className="flex justify-between"><span>Btw {BTW_PERCENTAGE}%</span><span>{eur(f.btw)}</span></p>
          <p className="flex justify-between font-bold"><span>Totaal</span><span>{eur(f.totaal)}</span></p>
        </div>
        <div className="flex gap-2">
          {(["concept", "verstuurd", "betaald"] as const).map((s) => (
            <button key={s} onClick={() => zetStatus(s)} className={`flex-1 rounded-lg px-2 py-2 text-sm font-bold ${f.status === s ? STATUS_KLEUR[s] + " ring-2 ring-[#1E5079]/40" : "border border-slate-300 text-slate-600"}`}>{STATUS_NAAM[s]}</button>
          ))}
        </div>
        {f.email
          ? <button disabled={bezig} onClick={verstuur} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E5079] p-3 font-bold text-white disabled:opacity-50"><Send className="size-4" /> {bezig ? "Bezig met versturen…" : f.status === "concept" ? `Versturen naar ${f.email}` : "Opnieuw versturen"}</button>
          : <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Vul bij het maken een e-mailadres in om de factuur te kunnen versturen.</p>}
        {melding && <p className={`text-sm font-semibold ${melding.ok ? "text-green-700" : "text-red-600"}`}>{melding.tekst}</p>}
        <button onClick={() => openKlantPdf(f)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 p-3 font-bold text-slate-700"><Printer className="size-4" /> Download als PDF</button>
      </div>
    </div>
  );
}

function BartForm() {
  const [g, zet] = useBartGegevens();
  const [open, setOpen] = useState(false);
  const velden: [keyof BartGegevens, string][] = [["bedrijf", "Bedrijfsnaam"], ["adres", "Adres en plaats"], ["kvk", "KvK-nummer"], ["btw", "Btw-nummer (nog invullen)"], ["iban", "IBAN (nog invullen)"], ["telefoon", "Telefoon"], ["email", "E-mail"]];
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left font-bold">Jouw bedrijfsgegevens op de facturen<span className="text-sm font-semibold text-[#1E5079] underline">{open ? "Klaar" : "Aanpassen"}</span></button>
      {open && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {velden.map(([k, naam]) => (
            <label key={k} className="text-xs font-semibold text-slate-600">{naam}<input defaultValue={g[k]} onBlur={(e) => zet({ ...g, [k]: e.target.value.trim() })} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base font-normal text-slate-900" /></label>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- monteur: zijn eigen facturen ---------- */
export function MijnFacturen({ naam, data, leden, pl }: { naam: string; data: Record<string, Week>; leden: Bedrijf[]; pl: boolean }) {
  useBartGegevens();
  const [betaald] = useBetaald();
  const [open, setOpen] = useState<Factuur | null>(null);
  const mijn = maakFacturen(data, leden).filter((f) => f.naam === naam);
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold">{pl ? "Moje faktury" : "Mijn facturen"}</h2>
      <p className="text-sm text-slate-500">{pl ? "Faktura tworzy się sama, gdy Bart zatwierdzi tydzień." : "Je factuur wordt vanzelf gemaakt zodra Bart je week goedkeurt."}</p>
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        {mijn.length === 0 && <p className="p-4 text-sm text-slate-500">{pl ? "Brak faktur." : "Nog geen facturen."}</p>}
        {mijn.map((f) => (
          <button key={f.id} onClick={() => setOpen(f)} className="flex w-full items-center gap-3 border-b border-slate-100 p-4 text-left last:border-0">
            <FileText className="size-5 shrink-0 text-[#1E5079]" />
            <span className="min-w-0 flex-1"><span className="block font-semibold">{pl ? "Tydzień" : "Week"} {f.week}</span><span className="text-sm text-slate-500">{f.nummer}</span></span>
            <span className="text-right"><span className="block font-bold">{eur(f.totaal)}</span>
              <span className={`text-xs font-semibold ${betaald[f.id] ? "text-green-700" : "text-amber-600"}`}>{betaald[f.id] ? (pl ? "Zapłacone" : "Betaald") : (pl ? "Niezapłacone" : "Nog niet betaald")}</span></span>
          </button>
        ))}
      </div>
      {open && <FactuurVenster f={open} pl={pl} sluit={() => setOpen(null)} />}
    </section>
  );
}

/* ---------- Bart: inkomende facturen en wat elk project oplevert ---------- */
/** Een duidelijke aanwijzing met een vingertje dat omhoog wijst naar wat je kunt aantikken. */
function Wijzer({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#1E5079]/20 bg-blue-50 p-3 text-sm font-medium leading-snug text-[#1E5079] md:p-4 md:text-base">
      <span className="text-3xl leading-none" aria-hidden>👇</span>
      <p>{children}</p>
    </div>
  );
}

export function FacturenKantoor({ data, leden, projecten }: { data: Record<string, Week>; leden: Bedrijf[]; projecten: string[] }) {
  useBartGegevens();
  const [betaald, zetBetaald] = useBetaald();
  const [klant, zetKlant] = useProjectPrijs();
  const [deel, setDeel] = useState<"alle" | "in" | "project">("alle");
  const [open, setOpen] = useState<Factuur | null>(null);
  const [kf, zetKf] = useKlantFacturen();
  const [projectDocs] = useMap<{ email?: string }>("projecten");
  const [maakVoor, setMaakVoor] = useState<string | null>(null);
  const [openKf, setOpenKf] = useState<string | null>(null);
  const [zoek, setZoek] = useState("");
  const [filter, setFilter] = useState<"alles" | "open" | "betaald">("alles");
  const [soort, setSoort] = useState<"alles" | "klant" | "monteur">("alles");
  const alle = maakFacturen(data, leden);
  const weken = [...new Set(alle.map((f) => f.maandag.getTime()))];
  const openstaand = alle.filter((f) => !betaald[f.id]).reduce((s, f) => s + f.totaal, 0);

  const perProject = [...new Set([...projecten, ...alle.flatMap((f) => f.regels.map((r) => r.klant))])].map((p) => {
    let uren = 0, kosten = 0;
    for (const f of alle) for (const r of f.regels) if (r.klant === p) { uren += r.uren; kosten += r.uren * f.tarief; }
    return { p, uren, kosten };
  });

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Facturen</h1>
        <div className="flex rounded-xl bg-slate-200/70 p-1 text-sm font-semibold">
          {([["alle", "Alle facturen"], ["in", "Betalen aan monteurs"], ["project", "Factureren aan opdrachtgevers"]] as const).map(([k, t]) => (
            <button key={k} onClick={() => setDeel(k)} className={`rounded-lg px-3 py-1.5 ${deel === k ? "bg-white text-[#1E5079] shadow-sm" : "text-slate-600"}`}>{t}</button>
          ))}
        </div>
      </div>
      {deel === "alle" && <Wijzer>Tik op een factuur om hem te openen en als PDF te downloaden.</Wijzer>}
      {deel === "in" && alle.length > 0 && <Wijzer>Heb je de monteur betaald in je bank? Tik op Betalen, dan staat de factuur op Betaald.</Wijzer>}
      {deel === "project" && <Wijzer>Tik op Factuur maken om de factuur aan de opdrachtgever te maken en te versturen.</Wijzer>}

      {deel === "alle" && (() => {
        const rijen = [
          ...kf.map((f) => ({ soort: "klant" as const, id: f.id, nummer: f.nummer, datum: f.datum, titel: f.project.split(", ").slice(1).join(", ") || f.project, sub: `${f.project.split(", ")[0]} · aan opdrachtgever`, bedrag: f.totaal, status: f.status })),
          ...alle.map((f) => { const d = new Date(f.maandag); d.setDate(d.getDate() + 4); return { soort: "monteur" as const, id: f.id, nummer: f.nummer, datum: d.toISOString().slice(0, 10), titel: f.lid?.bedrijf || f.naam, sub: `${f.naam} · week ${f.week} · van monteur`, bedrag: f.totaal, status: (betaald[f.id] ? "betaald" : "tebetalen") as keyof typeof STATUS_NAAM }; }),
        ]
          .filter((x) => soort === "alles" || x.soort === soort)
          .filter((x) => filter === "alles" || (filter === "betaald" ? x.status === "betaald" : x.status !== "betaald"))
          .filter((x) => !zoek.trim() || `${x.titel} ${x.sub} ${x.nummer}`.toLowerCase().includes(zoek.trim().toLowerCase()))
          .sort((a, b) => b.datum.localeCompare(a.datum));
        const chip = (aan: boolean) => `rounded-full px-3 py-1.5 text-sm font-semibold ${aan ? "bg-[#1E5079] text-white" : "bg-white text-slate-700 shadow-sm"}`;
        return (
          <>
            <input value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder="Zoek op naam, project of factuurnummer" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-base" />
            <div className="flex flex-wrap gap-2">
              {([["alles", "Alles"], ["klant", "Aan opdrachtgevers"], ["monteur", "Van monteurs"]] as const).map(([k, t]) => <button key={k} onClick={() => setSoort(k)} className={chip(soort === k)}>{t}</button>)}
              <span className="w-2" />
              {([["alles", "Alle statussen"], ["open", "Open"], ["betaald", "Betaald"]] as const).map(([k, t]) => <button key={k} onClick={() => setFilter(k)} className={chip(filter === k)}>{t}</button>)}
            </div>
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              {rijen.length === 0 && <p className="p-4 text-slate-500">Geen facturen gevonden.</p>}
              {rijen.map((x) => (
                <button key={x.soort + x.id} onClick={() => (x.soort === "klant" ? setOpenKf(x.id) : setOpen(alle.find((f) => f.id === x.id) ?? null))} className="flex w-full items-center gap-3 border-b border-slate-100 p-4 text-left last:border-0 hover:bg-slate-50">
                  <FileText className={`size-5 shrink-0 ${x.soort === "klant" ? "text-green-700" : "text-[#1E5079]"}`} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{x.titel}</span><span className="text-sm text-slate-500">{x.nummer} · {datumLang(x.datum)} · {x.sub}</span></span>
                  <span className="text-right"><span className="block font-bold">{eur(x.bedrag)}</span><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_KLEUR[x.status]}`}>{STATUS_NAAM[x.status]}</span></span>
                </button>
              ))}
            </div>
          </>
        );
      })()}

      {deel === "in" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">Moet je nog betalen aan monteurs</p><p className="text-2xl font-bold text-[#1E5079]">{eur(openstaand)}</p></div>
            <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">Facturen van monteurs open</p><p className="text-2xl font-bold">{alle.filter((f) => !betaald[f.id]).length}</p></div>
          </div>
          {alle.length === 0 && <p className="rounded-2xl bg-white p-4 text-slate-500 shadow-sm">Nog geen facturen. Ze komen vanzelf zodra je bij Uren een week goedkeurt.</p>}
          {weken.map((t) => {
            const fs = alle.filter((f) => f.maandag.getTime() === t);
            return (
              <section key={t} className="overflow-hidden rounded-2xl bg-white shadow-sm">
                <h2 className="flex justify-between border-b border-slate-100 p-4 font-bold"><span>Week {fs[0].week}</span><span>{eur(fs.reduce((s, f) => s + f.totaal, 0))}</span></h2>
                {fs.map((f) => (
                  <div key={f.id} className="flex items-center gap-3 border-b border-slate-100 p-4 last:border-0">
                    <button onClick={() => setOpen(f)} className="min-w-0 flex-1 text-left">
                      <span className="block font-semibold">{f.lid?.bedrijf || f.naam}</span>
                      <span className="text-sm text-slate-500">{f.naam} · {uurTekst(f.uren)} · {f.nummer}</span>
                    </button>
                    <span className="font-bold">{eur(f.totaal)}</span>
                    <button onClick={() => zetBetaald({ ...betaald, [f.id]: !betaald[f.id] })} className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${betaald[f.id] ? "bg-green-100 text-green-800" : "border border-slate-300 text-slate-700"}`}>
                      {betaald[f.id] ? <><Check className="size-3.5" /> Betaald</> : "Betalen"}
                    </button>
                  </div>
                ))}
              </section>
            );
          })}
        </>
      )}
      {deel === "project" && (
        <div className="space-y-3">
        <BartForm />
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">Factureer je aan opdrachtgevers</p><p className="text-2xl font-bold text-[#1E5079]">{eur(perProject.reduce((s, x) => s + (klant[x.p] ?? 0), 0))}</p></div>
          <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">Kost je aan monteurs</p><p className="text-2xl font-bold">{eur(perProject.reduce((s, x) => s + x.kosten, 0))}</p></div>
          <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">Houd je over</p><p className="text-2xl font-bold text-green-700">{eur(perProject.reduce((s, x) => s + (klant[x.p] ?? 0) - x.kosten, 0))}</p></div>
        </div>
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-xs text-slate-500"><th className="p-3">Project / opdrachtgever</th><th className="p-3 text-right">Uren</th><th className="p-3 text-right">Factureer je</th><th className="p-3 text-right">Betaal je monteurs</th><th className="p-3 text-right">Houd je over</th><th className="p-3 text-right">Factuur</th></tr></thead>
            <tbody>
              {perProject.map(({ p, uren, kosten }) => {
                const g = klant[p] ?? 0;
                const over = g - kosten;
                return (
                  <tr key={p} className="border-b border-slate-100 last:border-0">
                    <td className="p-3"><span className="block font-semibold">{p.split(", ").slice(1).join(", ") || p}</span><span className="text-xs text-slate-500">{p.split(", ")[0]}</span></td>
                    <td className="p-3 text-right">{uurTekst(uren)}</td>
                    <td className="p-3 text-right">
                      <span className="inline-flex items-center gap-1">€<input inputMode="numeric" value={g || ""} placeholder="0" onChange={(e) => zetKlant({ ...klant, [p]: parseInt(e.target.value.replace(/\D/g, "") || "0", 10) })} className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-right" /></span>
                    </td>
                    <td className="p-3 text-right">{eur(kosten)}</td>
                    <td className={`p-3 text-right font-bold ${g === 0 ? "text-slate-400" : over >= 0 ? "text-green-700" : "text-red-600"}`}>{g === 0 ? "–" : eur(over)}</td>
                    <td className="p-3 text-right">
                      {(() => { const bestaand = kf.find((f) => f.project === p); return bestaand
                        ? <button onClick={() => setOpenKf(bestaand.id)} className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_KLEUR[bestaand.status]}`}>{bestaand.nummer} · {STATUS_NAAM[bestaand.status]}</button>
                        : <button disabled={g === 0} onClick={() => setMaakVoor(p)} className="rounded-lg bg-[#1E5079] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-30">Factuur maken</button>; })()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-slate-100 p-3 text-xs text-slate-500">Factureer je = de prijs die je de opdrachtgever rekent (in te stellen bij Projecten). Betaal je monteurs = goedgekeurde uren × hun uurloon.</p>
        </div>        </div>
      )}
      {open && <FactuurVenster f={open} sluit={() => setOpen(null)} />}
      {maakVoor && <MaakKlantFactuur emailBegin={projectDocs[maakVoor]?.email ?? ""} project={maakVoor} prijs={klant[maakVoor] ?? 0} lijst={kf} opslaan={(f) => { zetKf([...kf, f]); setMaakVoor(null); setOpenKf(f.id); }} sluit={() => setMaakVoor(null)} />}
      {openKf && kf.find((f) => f.id === openKf) && <KlantFactuurVenster f={kf.find((f) => f.id === openKf)!} zetStatus={(st) => zetKf(kf.map((f) => (f.id === openKf ? { ...f, status: st } : f)))} sluit={() => setOpenKf(null)} />}
    </main>
  );
}
