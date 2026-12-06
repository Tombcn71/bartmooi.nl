"use client";
import { useEffect, useSyncExternalStore } from "react";

/* De gegevens van de kantoor-app staan in de database. Hier worden ze geladen, ververst (elke 10 seconden en bij terugkomen)
   en opgeslagen. Wijzigingen zijn meteen zichtbaar op het scherm en gaan op de achtergrond naar de database. */
export type Rol = "bart" | "monteur" | null;
type Docs = Record<string, Record<string, any>>;
type Staat = { geladen: boolean; rol: Rol; naam: string | null; docs: Docs; fout: string };

let staat: Staat = { geladen: false, rol: null, naam: null, docs: {}, fout: "" };
const luisteraars = new Set<() => void>();
const zend = () => luisteraars.forEach((f) => f());
const zetStaat = (n: Partial<Staat>) => { staat = { ...staat, ...n }; zend(); };

/** Op bartmooi.nl/team gedraag je je als monteur, ook als Barts inlog nog in de browser staat. */
const modus = () => (typeof location !== "undefined" && location.pathname.startsWith("/team") ? "?als=monteur" : "");
let bezigMetSchrijven = 0;
let gestart = false;

export async function laad() {
  if (bezigMetSchrijven > 0) return;
  try {
    const r = await fetch("/api/kantoor/data/" + modus(), { cache: "no-store" });
    const j = await r.json();
    if (bezigMetSchrijven > 0) return;
    zetStaat({ geladen: true, rol: j.rol ?? null, naam: j.naam ?? null, docs: j.docs ?? {}, fout: "" });
  } catch {
    zetStaat({ geladen: true, fout: "Geen verbinding." });
  }
}

function start() {
  if (gestart || typeof window === "undefined") return;
  gestart = true;
  laad();
  setInterval(laad, 10000);
  addEventListener("focus", laad);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && laad());
}

export function zetDoc(collectie: string, id: string, waarde: any | null) {
  const huidig = staat.docs[collectie] ?? {};
  const nieuw = { ...huidig };
  if (waarde === null) delete nieuw[id]; else nieuw[id] = waarde;
  zetStaat({ docs: { ...staat.docs, [collectie]: nieuw } });
  bezigMetSchrijven++;
  fetch("/api/kantoor/data/" + modus(), { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ collectie, id, waarde }) })
    .then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).fout || "Opslaan mislukt."); })
    .catch((e) => { zetStaat({ fout: e instanceof Error ? e.message : "Opslaan mislukt." }); })
    .finally(() => { bezigMetSchrijven--; if (bezigMetSchrijven === 0) laad(); });
}

export function useKantoorDB() {
  useEffect(start, []);
  return useSyncExternalStore((f) => { luisteraars.add(f); return () => { luisteraars.delete(f); }; }, () => staat, () => staat);
}

/** Een collectie als lijstje met id → waarde. `zetAlles` vergelijkt met wat er staat en slaat alleen de verschillen op. */
export function useMap<T>(collectie: string): [Record<string, T>, (nieuw: Record<string, T>) => void] {
  const s = useKantoorDB();
  const map = (s.docs[collectie] ?? EMPTY) as Record<string, T>;
  const zetAlles = (nieuw: Record<string, T>) => {
    const oud = staat.docs[collectie] ?? {};
    for (const id of Object.keys(oud)) if (!(id in nieuw)) zetDoc(collectie, id, null);
    for (const [id, w] of Object.entries(nieuw)) if (JSON.stringify(oud[id]) !== JSON.stringify(w)) zetDoc(collectie, id, w);
  };
  return [map, zetAlles];
}
const EMPTY: Record<string, any> = {};

export async function logout() {
  await fetch("/api/kantoor/login/", { method: "DELETE" });
  zetStaat({ rol: null, naam: null, docs: {} });
}
export async function login(naam: string, pin: string): Promise<string | null> {
  const r = await fetch("/api/kantoor/login/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ naam, pin }) });
  if (!r.ok) return (await r.json().catch(() => ({}))).fout || "Inloggen mislukt.";
  await laad();
  return null;
}
