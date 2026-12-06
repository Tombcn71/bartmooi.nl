// Gedeelde onderdelen van de kantoor-app op de server: database, sessies en rechten.
import postgres from "postgres";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

let _sql: ReturnType<typeof postgres> | null = null;
export const sql = () => (_sql ??= postgres(process.env.DATABASE_URL!, { max: 3, idle_timeout: 20, prepare: false }));

const sleutelBytes = () => createHash("sha256").update(process.env.KANTOOR_SECRET ?? "").digest();
const gelijk = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Pincodes worden versleuteld bewaard; alleen Bart kan ze terugzien (voor de WhatsApp-uitnodiging). */
export function versleutel(t: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", sleutelBytes(), iv);
  const ct = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}
export function ontsleutel(s: string) {
  try {
    const b = Buffer.from(s, "base64");
    const d = createDecipheriv("aes-256-gcm", sleutelBytes(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
  } catch { return ""; }
}

const COOKIE = "k_sessie";
const DOMEIN = process.env.NODE_ENV === "production" ? ".bartmooi.nl" : undefined;
const teken = (t: string) => createHmac("sha256", sleutelBytes()).update(t).digest("hex");

export async function zetSessie(naam: string) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 90;
  const t = `${Buffer.from(naam).toString("base64url")}.${exp}`;
  (await cookies()).set(COOKIE, `${t}.${teken(t)}`, { domain: DOMEIN, path: "/", httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 90 });
}
export async function wisSessie() {
  (await cookies()).set(COOKIE, "", { domain: DOMEIN, path: "/", maxAge: 0 });
}

export type Sessie = { rol: "bart" } | { rol: "monteur"; naam: string } | null;
/** `alsMonteur`: voor bartmooi.nl/team. Dan telt Barts inlog niet mee, ook niet als die in deze browser nog onthouden is. */
export async function sessie(alsMonteur = false): Promise<Sessie> {
  const c = await cookies();
  const admin = process.env.ADMIN_TOKEN;
  // Lokaal testen (npm run dev) hoeft Bart niet in te loggen; op de echte site blijft de inlog verplicht.
  if (!alsMonteur && process.env.NODE_ENV !== "production") return { rol: "bart" };
  if (!alsMonteur && admin && c.get("admin_token")?.value === admin) return { rol: "bart" };
  const v = c.get(COOKIE)?.value;
  if (!v) return null;
  const [n, exp, sig] = v.split(".");
  if (!n || !exp || !sig || !gelijk(sig, teken(`${n}.${exp}`)) || Number(exp) < Date.now()) return null;
  const naam = Buffer.from(n, "base64url").toString();
  // Alleen nog geldig als de monteur nog in het team staat.
  const r = await sql()`select 1 from k_doc where collectie = 'team' and id = ${naam}`;
  return r.length ? { rol: "monteur", naam } : null;
}

export { gelijk };
