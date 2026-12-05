import { sql } from "@/kantoor-server";

/** Openbare lijst met certificaten voor opdrachtgevers; alleen met de geheime code uit de deellink. */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const db = sql();
  const [tok] = await db`select waarde from k_doc where collectie = 'deeltoken' and id = 'huidig'`;
  if (!t || !tok || tok.waarde.token !== t) return Response.json({ fout: "Deze link is niet geldig." }, { status: 404 });
  const certs = await db`select id, waarde from k_doc where collectie = 'certs'`;
  const team = await db`select id from k_doc where collectie = 'team'`;
  return Response.json({ certs: certs.map((r) => ({ ...r.waarde, id: r.id })), monteurs: team.map((r) => r.id) });
}
