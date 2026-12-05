import { NextResponse, type NextRequest } from "next/server";

/*
 * Eén project, drie adressen:
 *  - www.bartmooi.nl      → de website
 *  - kantoor.bartmooi.nl  → de kantoor-app (/kantoor)
 *  - offerte.bartmooi.nl  → de calculator en Barts beheer (/offerte-app)
 */
const TALEN = ["nl", "en", "de", "pl"];
const TAAL_COOKIE = "bm_taal";

export function proxy(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  if (host.startsWith("kantoor.")) return kantoor(req);
  if (host.startsWith("offerte.") || process.env.OFFERTE_LOKAAL) return offerte(req);
  // Op www horen deze onderdelen niet: stuur door naar hun eigen adres (lokaal testen blijft werken).
  const p = req.nextUrl.pathname;
  if (host.endsWith("bartmooi.nl") && (p.startsWith("/offerte-app") || p.startsWith("/kantoor")) && !p.startsWith("/offerte-app/api/cron")) {
    const sub = p.startsWith("/kantoor") ? "kantoor" : "offerte";
    return NextResponse.redirect(`https://${sub}.bartmooi.nl${p.replace(/^\/(offerte-app|kantoor)/, "") || "/"}${req.nextUrl.search}`);
  }
  return NextResponse.next();
}

function kantoor(req: NextRequest) {
  const url = req.nextUrl.clone();
  if (url.pathname.startsWith("/api/")) return NextResponse.next();
  if (!url.pathname.startsWith("/kantoor")) url.pathname = "/kantoor" + url.pathname;
  return NextResponse.rewrite(url);
}

function offerte(req: NextRequest) {
  const url = req.nextUrl.clone();
  const { pathname } = url;
  const kaal = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname; // zonder slash aan het eind
  const lang = url.searchParams.get("lang");
  const verder = { request: { headers: new Headers(req.headers) } };
  const taal = lang && TALEN.includes(lang) ? lang : req.cookies.get(TAAL_COOKIE)?.value;
  if (taal && TALEN.includes(taal)) verder.request.headers.set("x-bm-taal", taal);

  const naar = (pad: string, metTaal = true) => {
    url.pathname = "/offerte-app" + pad;
    const res = metTaal ? NextResponse.rewrite(url, verder) : NextResponse.rewrite(url);
    res.headers.set("x-pathname", pathname);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    // Taal van de klant: ?lang= wordt onthouden, zodat de hele calculator in die taal blijft.
    if (lang && TALEN.includes(lang) && !pathname.startsWith("/admin")) res.cookies.set(TAAL_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
    return res;
  };

  // Bestanden en API: alleen het voorvoegsel.
  if (pathname.startsWith("/api/") || /\.[a-z0-9]+$/i.test(pathname)) return naar(pathname, pathname.startsWith("/api/"));

  // Beheer: alleen met inlog.
  if (pathname.startsWith("/admin")) {
    const token = process.env.ADMIN_TOKEN;
    if (process.env.NODE_ENV === "production" && kaal !== "/admin/login" && (!token || req.cookies.get("admin_token")?.value !== token))
      return NextResponse.redirect(new URL("/admin/login/", req.url));
    return naar(pathname, false);
  }

  if (["/aluminium", "/accepteer", "/offerte", "/terugbellen", "/meten", "/test-assistent", "/configurators"].some((p) => pathname.startsWith(p)) || kaal === "/widget" || kaal === "/chat")
    return naar(pathname);

  if (kaal === "/test") return naar("/test.html", false);

  // Alle overige adressen zijn configurators.
  return naar(pathname === "/" ? "/configurators" : `/configurators${pathname}`);
}

export const config = { matcher: ["/((?!_next/).*)"] };
