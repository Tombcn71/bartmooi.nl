"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, MoreHorizontal, X, type LucideIcon } from "lucide-react";

/* De omlijsting van de app: zijbalk op de computer (klapt in met het hamburgermenu),
   op de telefoon een onderbalk met de belangrijkste knoppen en de zijbalk als lade. */
export type NavItem = { id: string; label: string; Icon: LucideIcon; badge?: number; groep?: string; onder?: boolean };

const LOGO = "https://offerte.bartmooi.nl/bartmooi-logo-1.png";

export function Schil({ items, actief, kies, meer, voet, rechts, children }: { items: NavItem[]; actief: string; kies: (id: string) => void; meer: string; voet: ReactNode; rechts?: ReactNode; children: ReactNode }) {
  const [lade, setLade] = useState(false);
  const [dicht, setDicht] = useState(false);
  useEffect(() => { try { setDicht(localStorage.getItem("bm-zijbalk") === "dicht"); } catch {} }, []);
  const hamburger = () => {
    if (window.matchMedia("(min-width: 768px)").matches) { const n = !dicht; setDicht(n); try { localStorage.setItem("bm-zijbalk", n ? "dicht" : "open"); } catch {} }
    else setLade(!lade);
  };
  const groepen = [...new Set(items.map((i) => i.groep ?? ""))];
  const knop = (i: NavItem) => (
    <button key={i.id} onClick={() => { kies(i.id); setLade(false); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] font-semibold ${actief === i.id ? "bg-blue-50 text-[#1E5079]" : "text-slate-700 hover:bg-slate-100"}`}>
      <i.Icon className="size-5 shrink-0" />
      <span className="flex-1">{i.label}</span>
      {!!i.badge && <span className="grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-5 text-white">{i.badge}</span>}
    </button>
  );
  const menu = (
    <div className="flex h-full flex-col">
      <nav className="flex-1 space-y-4 overflow-y-auto p-3">
        {groepen.map((g) => (
          <div key={g}>
            {g && <p className="px-3 pb-1 text-xs font-semibold text-slate-500">{g}</p>}
            <div className="space-y-0.5">{items.filter((i) => (i.groep ?? "") === g).map(knop)}</div>
          </div>
        ))}
      </nav>
      <div className="space-y-2 border-t border-slate-200 p-3">{voet}</div>
    </div>
  );
  const onder = items.filter((i) => i.onder);
  return (
    <div className="min-h-dvh bg-[#f4f6f8]">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-3">
        <button onClick={hamburger} aria-label="Menu" className="grid size-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100">{lade ? <X className="size-6" /> : <Menu className="size-6" />}</button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="BartMooi" className="h-6 w-auto md:h-8" />
        <div className="ml-auto flex min-w-0 items-center gap-1.5 md:gap-2">{rechts}</div>
      </header>
      <div className="flex">
        <aside className={`sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 border-r border-slate-200 bg-white ${dicht ? "" : "md:block"}`}>{menu}</aside>
        {lade && (
          <div className="fixed inset-0 z-40 md:hidden" onClick={() => setLade(false)}>
            <div className="absolute inset-0 bg-black/40" />
            <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>{menu}</aside>
          </div>
        )}
        <div className="min-w-0 flex-1 pb-24 md:pb-8">{children}</div>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white pb-[max(0.25rem,env(safe-area-inset-bottom))] md:hidden">
        {onder.map((i) => (
          <button key={i.id} onClick={() => kies(i.id)} className={`relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${actief === i.id ? "text-[#1E5079]" : "text-slate-500"}`}>
            <i.Icon className="size-6" />
            {i.label}
            {!!i.badge && <span className="absolute left-1/2 top-1 ml-2 grid min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-4 text-white">{i.badge}</span>}
          </button>
        ))}
        {items.length > onder.length && (
          <button onClick={() => setLade(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-slate-500"><MoreHorizontal className="size-6" />{meer}</button>
        )}
      </nav>
    </div>
  );
}
