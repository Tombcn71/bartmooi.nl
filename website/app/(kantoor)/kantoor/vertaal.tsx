"use client";
import { useEffect, useRef, type ReactNode } from "react";

/* Kantoor van Bart in het Pools: alle vaste teksten worden vertaald, ingevulde dingen (namen, projecten, opdrachten) blijven zoals ze zijn. */
const PL: Record<string, string> = {
  "Monteur…": "Monter…",
  "Hier staan de certificaten van je monteurs. Dit kun je doen:": "Tutaj są certyfikaty Twoich monterów. Możesz:",
  "Tik op Kopieer link en stuur de link naar een opdrachtgever. Hij ziet dan alle certificaten en kan ze downloaden.": "Dotknij Kopiuj link i wyślij go zleceniodawcy. Zobaczy wszystkie certyfikaty i będzie mógł je pobrać.",
  "Een rood of oranje label betekent dat een certificaat verlopen is of binnenkort verloopt.": "Czerwona lub pomarańczowa etykieta oznacza, że certyfikat wygasł lub wkrótce wygasa.",
  "De monteurs uploaden hun certificaten zelf in hun app.": "Monterzy sami wgrywają certyfikaty w swojej aplikacji.",
  "Hier beheer je je monteurs. Dit kun je doen:": "Tutaj zarządzasz monterami. Możesz:",
  "Tik op het WhatsApp-logo om hem de link en pincode te sturen.": "Dotknij logo WhatsApp, aby wysłać mu link i PIN.",
  "Tik op Bedrijfsgegevens om zijn uurloon en bedrijfsgegevens aan te passen.": "Dotknij Dane firmy, aby zmienić jego stawkę i dane firmy.",
  "Tik op PL of NL om de taal van het bericht te kiezen.": "Dotknij PL lub NL, aby wybrać język wiadomości.",
  "Iemand nieuw toevoegen doe je onderaan.": "Nową osobę dodasz na dole.",
  "Tik op een datum, de prijs of de omschrijving om ze aan te passen. Een nieuw project voeg je onderaan toe.": "Dotknij daty, ceny lub opisu, aby je zmienić. Nowy projekt dodasz na dole.",
  "Tik op een factuur om hem te openen en als PDF te downloaden.": "Dotknij faktury, aby ją otworzyć i pobrać jako PDF.",
  "Heb je de monteur betaald in je bank? Tik op Betalen, dan staat de factuur op Betaald.": "Zapłaciłeś monterowi w banku? Dotknij Zapłać, a faktura będzie oznaczona jako zapłacona.",
  "Tik op Factuur maken om de factuur aan de opdrachtgever te maken en te versturen.": "Dotknij Utwórz fakturę, aby przygotować i wysłać fakturę zleceniodawcy.",
  "Meer": "Więcej",
  "Beheer": "Zarządzanie",
  "Werk": "Praca",
  "Naar kantoor": "Do biura",
  "Bekijk als monteur…": "Zobacz jako monter…",
  "E-mail opdrachtgever (voor de factuur)": "E-mail zleceniodawcy (do faktury)",
  "E-mail van de opdrachtgever (voor de factuur)": "E-mail zleceniodawcy (do faktury)",
  "Te betalen": "Do zapłaty",
  "Voorbeeldgegevens laden": "Wczytaj dane przykładowe",
  "Vul bij het maken een e-mailadres in om de factuur te kunnen versturen.": "Podaj adres e-mail przy tworzeniu, aby móc wysłać fakturę.",
  "Opnieuw versturen": "Wyślij ponownie",
  "Bezig met versturen…": "Wysyłanie…",
  "Adres en plaats": "Adres i miejscowość",
  "Aanpassen": "Edytuj",
  "Jouw bedrijfsgegevens op de facturen": "Dane Twojej firmy na fakturach",
  "Alle facturen": "Wszystkie faktury",
  "Alle statussen": "Wszystkie statusy",
  "Open": "Otwarte",
  "Aan opdrachtgevers": "Dla zleceniodawców",
  "Van monteurs": "Od monterów",
  "Alles": "Wszystko",
  "Zoek op naam, project of factuurnummer": "Szukaj po nazwie, projekcie lub numerze faktury",
  "Geen facturen gevonden.": "Nie znaleziono faktur.",
  "Factuur maken": "Utwórz fakturę",
  "Factuur opslaan": "Zapisz fakturę",
  "E-mail opdrachtgever": "E-mail zleceniodawcy",
  "Omschrijving": "Opis",
  "Bijv. Vervangen van 4 kunststof kozijnen achterkant": "Np. Wymiana 4 okien PCV z tyłu",
  "Projectprijs (excl. btw)": "Cena projektu (bez VAT)",
  "Excl. btw": "Bez VAT",
  "Concept": "Szkic",
  "Verstuurd": "Wysłana",
  "naam@voorbeeld.nl": "imie@przyklad.pl",
  "Adres, bijv. Kerkstraat 5": "Adres, np. Kerkstraat 5",
  "Bedrijfsgegevens": "Dane firmy",
  "Bedrijfsnaam": "Nazwa firmy",
  "Begindatum": "Data rozpoczęcia",
  "Bekijk als monteur": "Zobacz jako monter",
  "Preview": "Podgląd",
  "Betaal je monteurs": "Płacisz monterom",
  "Betaald": "Zapłacone",
  "Betalen": "Zapłać",
  "Betalen aan monteurs": "Płatności dla monterów",
  "Bezig": "W toku",
  "Bijv. 3 kozijnen plaatsen achterkant, sleutel bij de buren.": "Np. 3 okna z tyłu, klucz u sąsiadów.",
  "Bijv. 4500": "Np. 4500",
  "Btw verlegd (onderaanneming).": "Odwrotne obciążenie VAT (podwykonawstwo).",
  "Btw-nummer": "Numer VAT",
  "Certificaten": "Certyfikaty",
  "Download als PDF": "Pobierz PDF",
  "Een nieuw project staat meteen in het planbord en bij de monteurs in de lijst.": "Nowy projekt od razu pojawia się w planie i na liście monterów.",
  "Einddatum": "Data zakończenia",
  "Factureer je": "Fakturujesz",
  "Factureer je = de prijs die je de opdrachtgever rekent (in te stellen bij Projecten). Betaal je monteurs = goedgekeurde uren × hun uurloon.": "Fakturujesz = cena dla zleceniodawcy (ustawiana w Projektach). Płacisz monterom = zatwierdzone godziny × ich stawka.",
  "Factureer je aan opdrachtgevers": "Fakturujesz zleceniodawcom",
  "Facturen": "Faktury",
  "Facturen van monteurs open": "Otwarte faktury monterów",
  "Factureren aan opdrachtgevers": "Fakturowanie zleceniodawców",
  "Factuur": "Faktura",
  "Geen certificaten": "Brak certyfikatów",
  "Geen telefoonnummer": "Brak numeru telefonu",
  "geen bedrijf": "brak firmy",
  "Geldig": "Ważny",
  "Goedgekeurd": "Zatwierdzone",
  "Goedkeuren": "Zatwierdź",
  "Hele week (ma t/m vr) hetzelfde": "Cały tydzień (pon–pt) tak samo",
  "Home": "Start",
  "Houd je over": "Zostaje ci",
  "Iemand toevoegen": "Dodaj osobę",
  "Ingestuurd": "Wysłane",
  "Ja, verwijderen": "Tak, usuń",
  "Klaar": "Gotowe",
  "Klant, bijv. Familie Bakker": "Klient, np. rodzina Bakker",
  "Kopieer link": "Kopiuj link",
  "Kost je aan monteurs": "Kosztują cię monterzy",
  "KvK-nummer": "Numer KvK",
  "Leeg": "Puste",
  "Link voor opdrachtgevers": "Link dla zleceniodawców",
  "Moet je nog betalen aan monteurs": "Musisz jeszcze zapłacić monterom",
  "Monteur": "Monter",
  "Naam": "Imię",
  "Nee": "Nie",
  "Nog geen facturen. Ze komen vanzelf zodra je bij Uren een week goedkeurt.": "Brak faktur. Pojawią się same, gdy zatwierdzisz tydzień w Godzinach.",
  "Nog geen projecten.": "Brak projektów.",
  "Nog niemand in het team.": "Nikogo jeszcze nie ma w zespole.",
  "Nog niets ingevuld.": "Jeszcze nic nie wpisano.",
  "Omschrijving toevoegen": "Dodaj opis",
  "Opdracht": "Zadanie",
  "Opslaan": "Zapisz",
  "Oranje = staat die dag al ergens anders; aantikken verplaatst hem hierheen.": "Pomarańczowy = tego dnia jest już gdzie indziej; dotknięcie przeniesie go tutaj.",
  "Planning": "Planowanie",
  "Prijs": "Cena",
  "Prijs voor de opdrachtgever (€, excl. btw)": "Cena dla zleceniodawcy (€, bez VAT)",
  "Project": "Projekt",
  "Project / opdrachtgever": "Projekt / zleceniodawca",
  "Project toevoegen": "Dodaj projekt",
  "Projecten": "Projekty",
  "Sluiten": "Zamknij",
  "Straks krijgt een nieuwe monteur een sms met zijn eigen link naar de app.": "Nowy monter dostanie wiadomość z własnym linkiem do aplikacji.",
  "Stuur link en pincode via WhatsApp": "Wyślij link i PIN przez WhatsApp",
  "Taal van het bericht": "Język wiadomości",
  "Team": "Zespół",
  "Telefoonnummer": "Numer telefonu",
  "Terug": "Wstecz",
  "Tik op een monteur voor de details per dag.": "Dotknij montera, aby zobaczyć szczegóły dnia.",
  "Tik op een vak om monteurs en een opdracht in te plannen. De monteur ziet het meteen op zijn telefoon.": "Dotknij pola, aby zaplanować monterów i zadanie. Monter od razu widzi to w telefonie.",
  "Toevoegen": "Dodaj",
  "Totaal": "Razem",
  "Uren": "Godziny",
  "Uren van de monteurs": "Godziny monterów",
  "Uurloon (€ per uur)": "Stawka (€ za godzinę)",
  "Uurtarief (€)": "Stawka godzinowa (€)",
  "Verloopt binnenkort": "Wkrótce wygasa",
  "Verlopen": "Wygasł",
  "Volgende week": "Następny tydzień",
  "Vooruit": "Dalej",
  "Vorige week": "Poprzedni tydzień",
  "Wat voor project en wat moet er gebeuren? Bijv. 4 kunststof kozijnen vervangen achterkant.": "Jaki projekt i co trzeba zrobić? Np. wymiana 4 okien PCV z tyłu.",
  "Week": "Tydzień",
  "Verwijderen": "Usuń",
  "Wie gaat erheen?": "Kto jedzie?",
  "monteurs aan het werk vandaag": "monterzy dziś w pracy",
  "monteurs aan het werk op maandag": "monterzy w pracy w poniedziałek",
  "lopende klussen vandaag": "trwające prace dziś",
  "lopende klussen op maandag": "trwające prace w poniedziałek",
  "niet ingepland": "niezaplanowani",
  "projecten die aandacht nodig hebben": "projekty wymagające uwagi",
  "toon weer alle projecten": "pokaż wszystkie projekty",
  "einddatum voorbij": "termin minął",
  "tot": "do",
  "uur ·": "godz. ·",
  "· pincode": "· PIN",
  "· week": "· tydzień",
  "← Andere persoon": "← Inna osoba",
  "Ma": "Pn", "Di": "Wt", "Wo": "Śr", "Do": "Cz", "Vr": "Pt", "Za": "So", "Zo": "Nd",
  "ma": "pn", "di": "wt", "wo": "śr", "do": "cz", "vr": "pt", "za": "so", "zo": "nd",
  "Maandag": "Poniedziałek", "Dinsdag": "Wtorek", "Woensdag": "Środa", "Donderdag": "Czwartek", "Vrijdag": "Piątek", "Zaterdag": "Sobota", "Zondag": "Niedziela",
};
const dagen = (n: string) => (n === "1" ? "dzień" : "dni");
const REGELS: [RegExp, (...m: string[]) => string][] = [
  [/^budget (\d+)% op, nog (\d+) dagen? ingepland$/, (_, a, b) => `budżet wykorzystany w ${a}%, zaplanowano jeszcze ${b} ${dagen(b)}`],
  [/^budget (\d+)% op$/, (_, a) => `budżet wykorzystany w ${a}%`],
  [/^(\d+) dagen? over einddatum$/, (_, a) => `${a} ${dagen(a)} po terminie`],
  [/^kosten straks (\d+)% van de prijs$/, (_, a) => `koszty wyniosą ${a}% ceny`],
  [/^Staat al bij (.+)$/, (_, a) => `Już jest u: ${a}`],
  [/^Versturen naar (.+)$/, (_, a) => `Wyślij do ${a}`],
  [/^Verstuurd naar (.+)\.$/, (_, a) => `Wysłano do ${a}.`],
  [/^Factuur (.+)$/, (_, a) => `Faktura ${a}`],
  [/^Btw (\d+)%$/, (_, a) => `VAT ${a}%`],
  [/^(.+) · aan opdrachtgever$/, (_, a) => `${a} · dla zleceniodawcy`],
  [/^(.+) · van monteur$/, (_, a) => `${a} · od montera`],
  [/^(.+) · Te betalen$/, (_, a) => `${a} · Do zapłaty`],
  [/^(.+) · Concept$/, (_, a) => `${a} · Szkic`],
  [/^(.+) · Verstuurd$/, (_, a) => `${a} · Wysłana`],
  [/^(.+) · Betaald$/, (_, a) => `${a} · Zapłacone`],
  [/^Week (\d+)(.*)$/, (_, a, b) => `Tydzień ${a}${b}`],
  [/^Bijv\. (\d+)$/, (_, a) => `Np. ${a}`],
];

const MAAND: Record<string, string> = { januari: "stycznia", februari: "lutego", maart: "marca", april: "kwietnia", mei: "maja", juni: "czerwca", juli: "lipca", augustus: "sierpnia", september: "września", oktober: "października", november: "listopada", december: "grudnia", jan: "sty", feb: "lut", mrt: "mar", apr: "kwi", jun: "cze", jul: "lip", aug: "sie", sep: "wrz", okt: "paź", nov: "lis", dec: "gru" };

function vertaal(s: string): string | null {
  const t = s.trim();
  if (!t) return null;
  // datums zoals "23 nov", "10 februari 2026" of "16 nov – 4 dec"
  if (/^\d{1,2} [a-z]+( \d{4})?( – \d{1,2} [a-z]+( \d{4})?)?$/.test(t)) return s.replace(t, t.replace(/[a-z]+/g, (m) => MAAND[m] ?? m));
  const delen = t.split(/, (?=[a-z])/); // samengestelde redenen ("budget 85% op, 2 dagen over einddatum")
  const een = (x: string) => PL[x] ?? REGELS.reduce<string | null>((r, [re, f]) => r ?? (re.test(x) ? x.replace(re, f as never) : null), null);
  let uit = een(t);
  if (uit === null && delen.length > 1) { const v = delen.map(een); if (v.every(Boolean)) uit = v.join(", "); }
  return uit === null ? null : s.replace(t, uit);
}

const ATTR = ["placeholder", "title", "aria-label"];
type Met = Node & { __nl?: string };

/** Zet alles binnenin om naar het Pools (aan) of terug naar het Nederlands (uit), ook wat later verschijnt. */
export function Vertaal({ aan, children }: { aan: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let bezig = false;
    const tekst = (n: Met) => {
      const nu = n.nodeValue ?? "";
      if (n.__nl !== undefined && (nu === n.__nl || nu === vertaal(n.__nl))) { /* al bekend */ } else n.__nl = nu;
      const doel = aan ? vertaal(n.__nl!) ?? n.__nl! : n.__nl!;
      if (nu !== doel) n.nodeValue = doel;
    };
    const elem = (e: Element & { __nlAttr?: Record<string, string> }) => {
      for (const a of ATTR) {
        const v = e.getAttribute(a);
        if (v === null) continue;
        e.__nlAttr ??= {};
        const oud = e.__nlAttr[a];
        if (oud === undefined || (v !== oud && v !== vertaal(oud))) e.__nlAttr[a] = v;
        const doel = aan ? vertaal(e.__nlAttr[a]) ?? e.__nlAttr[a] : e.__nlAttr[a];
        if (v !== doel) e.setAttribute(a, doel);
      }
    };
    const loop = (n: Node) => {
      if (n.nodeType === 3) return tekst(n as Met);
      if (n.nodeType !== 1) return;
      const el = n as Element;
      if (el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.tagName === "SCRIPT") { elem(el); return; }
      elem(el);
      el.childNodes.forEach(loop);
    };
    const run = () => { if (bezig) return; bezig = true; loop(root); bezig = false; };
    run();
    const mo = new MutationObserver(() => { mo.disconnect(); run(); mo.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); });
    mo.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    return () => mo.disconnect();
  }, [aan]);
  return <div ref={ref}>{children}</div>;
}
