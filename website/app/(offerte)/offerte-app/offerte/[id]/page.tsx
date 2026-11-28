import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/offerte/db";
import { offertes } from "@/offerte/db/schema";
import { BEDRIJF } from "@/offerte/lib/bedrijf";
import { FOTO_GEVELS, FOTO_TYPES, fotoKleurVan, kozijnFotoPad } from "@/offerte/lib/kozijnfotos";
import { getSvgString } from "@/offerte/lib/renderSvgForPdf";
import { btwTekst, buildItemSpecs } from "@/app/(offerte)/offerte-app/lib/generate-offerte-pdf";
import { OfferteWeergave, type OfferteItemWeergave } from "./offerte-weergave";
import { TaalProvider } from "@/app/(offerte)/offerte-app/components/TaalContext";
import { getTaal } from "@/offerte/lib/taal-server";
import { isTaal, vertaal, LOCALE } from "@/offerte/lib/taal";

export const metadata: Metadata = { title: "Uw offerte", robots: { index: false, follow: false } };

type Item = { slug?: string; product?: string; prijs?: number; specs?: Record<string, string | number> };

export default async function OffertePagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [offerte] = await db.select().from(offertes).where(eq(offertes.id, id));
  if (!offerte) notFound();

  const data = offerte.data as any;
  // De offerte staat in de taal waarin de klant hem aanvroeg (ook als de link later uit de mail wordt geopend).
  const taal = isTaal(data.taal) ? data.taal : await getTaal();
  const loc = (LOCALE as Record<string, string>)[taal as string];
  const items: Item[] =
    Array.isArray(data.items) && data.items.length > 0
      ? data.items
      : [{ slug: data.slug, product: data.product ?? data.kozijnNaam ?? data.deurNaam ?? "Product", prijs: data.prijs, specs: data }];

  const weergave: OfferteItemWeergave[] = items.map((item) => {
    const specs = (item.specs ?? {}) as Record<string, string | number>;
    const slug = item.slug ?? "";
    const svg = slug
      ? getSvgString(
          slug,
          Number(specs.breedte) || undefined,
          Number(specs.hoogte) || undefined,
          String(specs.glas ?? specs.glasType ?? "") || undefined,
          String(specs.materiaal ?? "") || undefined,
        )
      : null;
    // Zelfde regel als de calculator: de buitenkleur (of lamellen/kleur); zonder kleurkeuze telt wit.
    const sleutels = Object.keys(specs);
    const norm = (k: string) => k.replace(/\s+/g, " ").trim();
    const kleurSleutel =
      sleutels.find((k) => /^kleur(\s+profiel)?\s*\(?\s*buiten|^kleur\s+lamellen$/i.test(norm(k))) ??
      sleutels.find((k) => /^kleur$/i.test(norm(k)) && !("kleurBuitenkant" in specs));
    const fotoKleur = kleurSleutel ? fotoKleurVan(String(specs[kleurSleutel])) : "wit";
    const foto = slug && FOTO_TYPES.has(slug) && fotoKleur ? kozijnFotoPad(FOTO_GEVELS[0].id, slug, fotoKleur) : null;
    return {
      product: item.product ?? "Product",
      prijs: Number(item.prijs ?? 0),
      btw: btwTekst(specs),
      specs: buildItemSpecs(specs),
      svg,
      foto,
      staand: Number(specs.hoogte) > Number(specs.breedte) * 1.15,
    };
  });

  const totaal = weergave.reduce((s, i) => s + i.prijs, 0);
  const intro = vertaal(taal, "Hartelijk dank voor uw aanvraag. Hieronder vindt u uw offerte.");

  const aanvraag = offerte.createdAt ?? new Date();
  const fmt = (d: Date) => d.toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" });
  const akkoordOp = data.acceptedAt ? new Date(data.acceptedAt) : null;

  return (
    <TaalProvider taal={taal}>
    <div className="min-h-screen bg-[#f1f5f9] pb-28">
      <OfferteWeergave
        offerteId={offerte.id}
        bedrijf={BEDRIJF}
        datum={fmt(aanvraag)}
        geldigTot={fmt(new Date(aanvraag.getTime() + 30 * 86_400_000))}
        referentie={offerte.id.slice(0, 8).toUpperCase()}
        klantPlaats={data.woonplaats ?? ""}
        klantNaam={data.naam ?? ""}
        intro={intro}
        items={weergave}
        totaal={totaal}
        btw={weergave[0]?.btw ?? "incl. btw"}
        geaccepteerd={
          akkoordOp
            ? {
                door: data.acceptedByNaam ?? data.naam ?? "",
                op: akkoordOp.toLocaleString(loc, { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Amsterdam" }),
              }
            : null
        }
      />
    </div>
    </TaalProvider>
  );
}
