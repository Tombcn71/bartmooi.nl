import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "node:crypto";
import { sessie, sql } from "@/kantoor-server";

const MODEL = process.env.VERTAAL_MODEL ?? "claude-haiku-5-5";

/**
 * Vertaalt een tekst van Bart (bijvoorbeeld de opdracht voor een monteur) van het Nederlands naar het Pools.
 * Elke vertaling wordt bewaard, zodat dezelfde tekst maar één keer vertaald wordt.
 */
export async function POST(req: Request) {
  const s = await sessie(new URL(req.url).searchParams.get("als") === "monteur");
  if (!s) return Response.json({ fout: "Niet ingelogd." }, { status: 401 });
  const { tekst } = (await req.json().catch(() => ({}))) as { tekst?: string };
  const t = String(tekst ?? "").trim().slice(0, 1500);
  if (!t) return Response.json({ vertaling: "" });

  const db = sql();
  const id = createHash("sha256").update(t).digest("hex").slice(0, 32);
  const [bewaard] = await db`select waarde from k_doc where collectie = 'vertalingen' and id = ${id}`;
  if (bewaard) return Response.json({ vertaling: bewaard.waarde.pl });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ vertaling: t }); // zonder sleutel: laat het origineel zien
  try {
    const r = await new Anthropic({ apiKey: key }).messages.create({
      model: MODEL,
      max_tokens: 600,
      system: "Je vertaalt korte werkinstructies van een kozijnenbedrijf van het Nederlands naar het Pools, voor monteurs op de bouwplaats. Gebruik gewone, duidelijke taal en de gangbare vakwoorden. Geef alleen de vertaling, zonder uitleg of aanhalingstekens. Straatnamen, namen en getallen blijven ongewijzigd.",
      messages: [{ role: "user", content: t }],
    });
    const pl = r.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    if (!pl) return Response.json({ vertaling: t });
    await db`insert into k_doc (collectie, id, waarde) values ('vertalingen', ${id}, ${db.json({ nl: t, pl })}) on conflict (collectie, id) do nothing`;
    return Response.json({ vertaling: pl });
  } catch {
    return Response.json({ vertaling: t });
  }
}
