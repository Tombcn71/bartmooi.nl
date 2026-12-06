import { sessie } from "@/kantoor-server";

const FEEDBACK_URL = process.env.FEEDBACK_URL ?? "https://www.kozijnsoftware.nl/api/feedback";

/** Feedback uit de kantoor-app. Gaat via de server door naar kozijnsoftware.nl (met een gedeeld geheim), zodat Tom het ziet in zijn admin. */
export async function POST(req: Request) {
  const s = await sessie(new URL(req.url).searchParams.get("als") === "monteur");
  if (!s) return Response.json({ error: "Niet ingelogd." }, { status: 401 });
  const geheim = process.env.FEEDBACK_SECRET;
  if (!geheim) return Response.json({ error: "Feedback is niet ingesteld." }, { status: 503 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const bericht = typeof body.bericht === "string" ? body.bericht.trim().slice(0, 5000) : "";
  if (!bericht) return Response.json({ error: "Bericht is leeg." }, { status: 400 });

  try {
    const res = await fetch(FEEDBACK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-feedback-secret": geheim },
      body: JSON.stringify({
        bron: "BartMooi Kantoor",
        naam: s.rol === "bart" ? "Bart" : `${s.naam} (monteur)`,
        email: "info@bartmooi.nl",
        categorie: body.categorie,
        bericht,
        magReageren: !!body.magReageren,
        pagina: typeof body.pagina === "string" ? body.pagina.slice(0, 200) : null,
      }),
    });
    if (!res.ok) return Response.json({ error: "Doorsturen mislukt." }, { status: 502 });
  } catch {
    return Response.json({ error: "Doorsturen mislukt." }, { status: 502 });
  }
  return Response.json({ success: true });
}
