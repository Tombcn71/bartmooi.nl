import { ontsleutel, sessie, sql, versleutel } from "@/kantoor-server";

/*
 * Alle gegevens van de kantoor-app. Wat je mag zien en wijzigen hangt af van wie je bent:
 *  - Bart (ingelogd via bartmooi.nl/admin): alles.
 *  - Monteur (naam + pincode): alleen zijn eigen uren, planning, certificaten en facturen.
 */
type Docs = Record<string, Record<string, any>>;
const GEHEIM = new Set(["pogingen", "vertalingen"]);
const ALLEEN_BART = new Set(["prijzen", "klantfacturen", "deeltoken"]);

export async function GET(req: Request) {
  const s = await sessie(new URL(req.url).searchParams.get("als") === "monteur");
  if (!s) return Response.json({ rol: null, naam: null, docs: {} }, { status: 401 });
  const rijen = await sql()`select collectie, id, waarde from k_doc`;
  const docs: Docs = {};
  for (const r of rijen) {
    const { collectie: c, id } = r as { collectie: string; id: string };
    let w = r.waarde;
    if (GEHEIM.has(c)) continue;
    if (s.rol === "monteur") {
      const eigen = id.startsWith(`${s.naam}|`);
      if (c === "team") { if (id !== s.naam) continue; }
      else if (c === "uren" || c === "planning" || c === "betaald") { if (!eigen) continue; }
      else if (c === "certs") { if (w.monteur !== s.naam) continue; }
      else if (c === "projecten" || c === "instellingen") { if (c === "instellingen" && id !== "bart") continue; }
      else continue;
    }
    if (c === "team") { const { pinEnc, ...rest } = w; w = s.rol === "bart" ? { ...rest, pin: pinEnc ? ontsleutel(pinEnc) : "" } : rest; }
    (docs[c] ??= {})[id] = w;
  }
  return Response.json({ rol: s.rol, naam: s.rol === "monteur" ? s.naam : null, docs });
}

export async function PUT(req: Request) {
  const s = await sessie(new URL(req.url).searchParams.get("als") === "monteur");
  if (!s) return Response.json({ fout: "Niet ingelogd." }, { status: 401 });
  const tekst = await req.text();
  if (tekst.length > 3_000_000) return Response.json({ fout: "Te groot." }, { status: 413 });
  const { collectie: c, id, waarde } = (JSON.parse(tekst || "{}") ?? {}) as { collectie?: string; id?: string; waarde?: any };
  if (!c || !id || typeof c !== "string" || typeof id !== "string" || GEHEIM.has(c)) return Response.json({ fout: "Ongeldig." }, { status: 400 });
  const db = sql();
  const [bestaand] = await db`select waarde from k_doc where collectie = ${c} and id = ${id}`;

  if (s.rol === "monteur") {
    const eigenUren = c === "uren" && id.startsWith(`${s.naam}|`);
    const eigenCert = c === "certs" && ((waarde && waarde.monteur === s.naam) || (!waarde && bestaand?.waarde.monteur === s.naam));
    if (!eigenUren && !eigenCert) return Response.json({ fout: "Geen toegang." }, { status: 403 });
    if (eigenUren) {
      if (!waarde || bestaand?.waarde.goedgekeurd || waarde.goedgekeurd) return Response.json({ fout: "Deze week is al goedgekeurd." }, { status: 403 });
    }
  } else if (ALLEEN_BART.has(c) === false && c === "team" && waarde) {
    if (!String(waarde.naam ?? "").trim()) return Response.json({ fout: "Naam ontbreekt." }, { status: 400 });
    const { pin, ...rest } = waarde;
    const pinEnc = pin ? versleutel(String(pin)) : bestaand?.waarde.pinEnc ?? "";
    await db`insert into k_doc (collectie, id, waarde) values ('team', ${id}, ${db.json({ ...rest, pinEnc })}) on conflict (collectie, id) do update set waarde = excluded.waarde, bijgewerkt = now()`;
    return Response.json({ ok: true });
  }

  if (waarde === null || waarde === undefined) await db`delete from k_doc where collectie = ${c} and id = ${id}`;
  else await db`insert into k_doc (collectie, id, waarde) values (${c}, ${id}, ${db.json(waarde)}) on conflict (collectie, id) do update set waarde = excluded.waarde, bijgewerkt = now()`;
  return Response.json({ ok: true });
}
