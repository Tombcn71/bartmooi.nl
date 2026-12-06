"use client";
import { useEffect, useState } from "react";

const bewaard = new Map<string, string>();

/** Toont een tekst van Bart in het Pools (via de vertaalservice), of het origineel als de monteur Nederlands kiest. */
export function Vertaald({ tekst, aan }: { tekst: string; aan: boolean }) {
  const [t, setT] = useState(aan ? bewaard.get(tekst) ?? tekst : tekst);
  useEffect(() => {
    if (!aan) { setT(tekst); return; }
    const b = bewaard.get(tekst);
    if (b) { setT(b); return; }
    let weg = false;
    const url = "/api/kantoor/vertaal/" + (location.pathname.startsWith("/team") ? "?als=monteur" : "");
    fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tekst }) })
      .then((r) => r.json())
      .then((j) => { if (j.vertaling) { bewaard.set(tekst, j.vertaling); if (!weg) setT(j.vertaling); } })
      .catch(() => {});
    return () => { weg = true; };
  }, [tekst, aan]);
  return <>{t}</>;
}
