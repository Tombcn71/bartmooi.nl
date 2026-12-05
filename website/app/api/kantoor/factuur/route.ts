// Verstuurt een factuur aan de opdrachtgever per e-mail, met de pdf als bijlage (Resend).
// Alleen voor Bart: vereist de inlog van bartmooi.nl/admin (cookie admin_token).
import { cookies } from "next/headers";
import { renderToBuffer, Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { createElement as h } from "react";

const eur = (n: number) => n.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
const tekst = (v: unknown, max: number) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
const getal = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) / 100 : 0);
const datumLang = (iso: string) => new Date(iso + "T12:00").toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });

const st = StyleSheet.create({
  pagina: { padding: 48, fontSize: 11, fontFamily: "Helvetica", color: "#0f172a" },
  titel: { fontSize: 22, color: "#1E5079", fontFamily: "Helvetica-Bold" },
  mute: { color: "#64748b" },
  kop: { flexDirection: "row", justifyContent: "space-between", marginTop: 28 },
  vet: { fontFamily: "Helvetica-Bold" },
  rij: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#e2e8f0" },
  tabel: { marginTop: 28 },
});

export async function POST(req: Request) {
  const token = process.env.ADMIN_TOKEN;
  const ingelogd = !!token && (await cookies()).get("admin_token")?.value === token;
  if (!ingelogd) return Response.json({ fout: "Log eerst in via bartmooi.nl/admin." }, { status: 401 });

  const d = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const b = (d.bart ?? {}) as Record<string, unknown>;
  const f = {
    nummer: tekst(d.nummer, 30), datum: tekst(d.datum, 10), project: tekst(d.project, 200), email: tekst(d.email, 120),
    omschrijving: tekst(d.omschrijving, 400) || "Werkzaamheden", excl: getal(d.excl), btw: getal(d.btw), totaal: getal(d.totaal),
  };
  const bart = { bedrijf: tekst(b.bedrijf, 80), adres: tekst(b.adres, 120), kvk: tekst(b.kvk, 20), btw: tekst(b.btw, 24), iban: tekst(b.iban, 40), telefoon: tekst(b.telefoon, 30), email: tekst(b.email, 80) };
  if (!f.nummer || !f.project || !/^\d{4}-\d{2}-\d{2}$/.test(f.datum) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email) || f.totaal <= 0)
    return Response.json({ fout: "Controleer het e-mailadres en de gegevens van de factuur." }, { status: 400 });

  const sleutel = process.env.RESEND_API_KEY;
  const van = process.env.CONTACT_VAN;
  if (!sleutel || !van) return Response.json({ fout: "E-mail is nog niet ingesteld." }, { status: 503 });

  const [klant, ...adres] = f.project.split(", ");
  const maakPdf = (metLogo: boolean) => renderToBuffer(
    h(Document, null,
      h(Page, { size: "A4", style: st.pagina },
        metLogo ? h(Image, { src: "https://offerte.bartmooi.nl/bartmooi-logo-1.png", style: { height: 42, width: 150, objectFit: "contain", marginBottom: 12 } }) : null,
        h(Text, { style: st.titel }, "Factuur"),
        h(Text, { style: st.mute }, `Nummer ${f.nummer} · ${datumLang(f.datum)}`),
        h(View, { style: st.kop },
          h(View, null, h(Text, { style: st.vet }, "Van"), h(Text, null, bart.bedrijf), h(Text, null, bart.adres), bart.kvk ? h(Text, null, `KvK ${bart.kvk}`) : null, bart.btw ? h(Text, null, `Btw ${bart.btw}`) : null, bart.telefoon ? h(Text, null, bart.telefoon) : null, bart.email ? h(Text, null, bart.email) : null),
          h(View, null, h(Text, { style: st.vet }, "Aan"), h(Text, null, klant), h(Text, null, adres.join(", ")), h(Text, null, f.email))),
        h(View, { style: st.tabel },
          h(View, { style: st.rij }, h(Text, null, f.omschrijving), h(Text, null, eur(f.excl))),
          h(View, { style: st.rij }, h(Text, { style: st.mute }, f.project), h(Text, null, "")),
          h(View, { style: st.rij }, h(Text, null, "Btw 21%"), h(Text, null, eur(f.btw))),
          h(View, { style: st.rij }, h(Text, { style: st.vet }, "Totaal"), h(Text, { style: st.vet }, eur(f.totaal)))),
        h(Text, { style: { marginTop: 24 } }, `Graag betalen binnen 14 dagen${bart.iban ? ` op ${bart.iban}` : ""} onder vermelding van ${f.nummer}.`)),
    ),
  );
  let pdf: Buffer;
  try { pdf = await maakPdf(true); } catch { pdf = await maakPdf(false); } // zonder logo als het logo even niet te laden is

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${sleutel}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: `${bart.bedrijf || "BartMooi"} <${van}>`,
      to: [f.email],
      reply_to: "info@bartmooi.nl",
      subject: `Factuur ${f.nummer} – ${bart.bedrijf || "BartMooi"}`,
      text: `Beste ${klant},\n\nHierbij ontvangt u factuur ${f.nummer} (${f.omschrijving}) voor ${eur(f.totaal)} incl. btw. De factuur zit als pdf in de bijlage.\n\nMet vriendelijke groet,\n${bart.bedrijf || "BartMooi"}`,
      attachments: [{ filename: `Factuur-${f.nummer}.pdf`, content: Buffer.from(pdf).toString("base64") }],
    }),
  });
  if (!r.ok) return Response.json({ fout: "Versturen mislukt. Probeer het later opnieuw." }, { status: 502 });
  return Response.json({ ok: true });
}
