import { gelijk, ontsleutel, sql, wisSessie, zetSessie } from "@/kantoor-server";

/** Monteur logt in met naam + pincode. Na 5 foute pogingen is inloggen 15 minuten geblokkeerd. */
export async function POST(req: Request) {
  const { naam, pin } = (await req.json().catch(() => ({}))) as { naam?: string; pin?: string };
  const n = String(naam ?? "").trim();
  const p = String(pin ?? "").trim();
  if (!n || !/^\d{4}$/.test(p)) return Response.json({ fout: "Naam of pincode klopt niet." }, { status: 400 });

  const sleutel = n.toLowerCase();
  const db = sql();
  const [poging] = await db`select waarde from k_doc where collectie = 'pogingen' and id = ${sleutel}`;
  const nu = Date.now();
  if (poging && poging.waarde.tot > nu) return Response.json({ fout: "Te vaak geprobeerd. Probeer het over een kwartier opnieuw." }, { status: 429 });

  const [lid] = await db`select id, waarde from k_doc where collectie = 'team' and lower(waarde->>'naam') = ${sleutel}`;
  const goed = !!lid && !!lid.waarde.pinEnc && gelijk(ontsleutel(lid.waarde.pinEnc), p);
  if (!goed) {
    const aantal = (poging?.waarde.aantal ?? 0) + 1;
    const waarde = { aantal: aantal >= 5 ? 0 : aantal, tot: aantal >= 5 ? nu + 15 * 60 * 1000 : 0 };
    await db`insert into k_doc (collectie, id, waarde) values ('pogingen', ${sleutel}, ${db.json(waarde)}) on conflict (collectie, id) do update set waarde = excluded.waarde, bijgewerkt = now()`;
    return Response.json({ fout: "Naam of pincode klopt niet." }, { status: 401 });
  }
  await db`delete from k_doc where collectie = 'pogingen' and id = ${sleutel}`;
  await zetSessie(lid.id);
  return Response.json({ ok: true, naam: lid.id });
}

export async function DELETE() {
  await wisSessie();
  return Response.json({ ok: true });
}
