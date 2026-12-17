import { createHash } from "crypto";
import { RowDataPacket } from "mysql2";
import { query, exec } from "../db";
import { translateMany, bhashiniEnabled } from "./bhashini";

/**
 * Server-side text localisation. Resolution order for every string:
 *   1. the editable UI dictionary (`ui_translations`, same one the client uses)
 *   2. the machine-translation cache (`mt_cache`, persisted so Bhashini is called once per string)
 *   3. Bhashini (when configured)
 *   4. the source text
 * Used for e-mails, API error messages, auto-filling the *_hi columns of CMS / listing rows,
 * and the `/api/translate` endpoint behind the client's dynamic-text translation.
 */

export type Lang = "en" | "hi";
export const asLang = (v: unknown): Lang => (v === "hi" ? "hi" : "en");

let dict: Map<string, string> = new Map();
let dictLoaded = 0;
const DICT_TTL = 60 * 1000;

async function dictionary(): Promise<Map<string, string>> {
  if (Date.now() - dictLoaded < DICT_TTL) return dict;
  try {
    const rows = await query<RowDataPacket[]>("SELECT en, hi FROM ui_translations WHERE hi <> ''");
    dict = new Map(rows.map((r) => [r.en as string, r.hi as string]));
    dictLoaded = Date.now();
  } catch { /* table may not exist yet during first boot */ }
  return dict;
}
/** Call after the admin edits the dictionary so the server picks it up immediately. */
export const invalidateDictionary = () => { dictLoaded = 0; };

const hash = (s: string) => createHash("sha1").update(s).digest("hex");

/** Translate many strings into `lang`. Output is aligned with input; never throws. */
export async function trMany(texts: Array<string | null | undefined>, lang: Lang): Promise<string[]> {
  const src = texts.map((t) => (t == null ? "" : String(t)));
  if (lang !== "hi") return src;
  const out = src.slice();
  const d = await dictionary();
  const pending: number[] = [];
  src.forEach((s, i) => {
    const k = s.trim();
    if (!k) return;
    const hit = d.get(s) ?? d.get(k);
    if (hit) out[i] = hit; else if (!/^[\d\s.,:/#₹%()+-]*$/.test(k)) pending.push(i);
  });
  if (!pending.length) return out;

  // persisted MT cache
  const hashes = Array.from(new Set(pending.map((i) => hash(src[i]))));
  try {
    const rows = await query<RowDataPacket[]>(
      `SELECT src_hash, target FROM mt_cache WHERE lang='hi' AND src_hash IN (${hashes.map(() => "?").join(",")})`, hashes as any
    );
    const cache = new Map(rows.map((r) => [r.src_hash as string, r.target as string]));
    for (const i of pending.slice()) {
      const t = cache.get(hash(src[i]));
      if (t) { out[i] = t; pending.splice(pending.indexOf(i), 1); }
    }
  } catch { /* cache table missing: fall through */ }
  if (!pending.length || !bhashiniEnabled()) return out;

  // Bhashini for whatever is left (deduplicated)
  const uniq = Array.from(new Set(pending.map((i) => src[i])));
  const translated = await translateMany(uniq, "hi", "en");
  const m = new Map(uniq.map((u, k) => [u, translated[k]]));
  for (const i of pending) {
    const t = m.get(src[i]);
    if (t && t !== src[i]) {
      out[i] = t;
      exec("INSERT IGNORE INTO mt_cache (src_hash, lang, src, target, provider) VALUES (:h,'hi',:s,:t,'bhashini')",
        { h: hash(src[i]), s: src[i], t }).catch(() => {});
    }
  }
  return out;
}

export async function tr(text: string | null | undefined, lang: Lang): Promise<string> {
  const [r] = await trMany([text], lang);
  return r;
}

/** Preferred language stored on a user account (defaults to English). */
export async function userLang(userId: number | null | undefined): Promise<Lang> {
  if (!userId) return "en";
  try {
    const rows = await query<RowDataPacket[]>("SELECT lang FROM users WHERE id=:id", { id: userId });
    return asLang(rows[0]?.lang);
  } catch { return "en"; }
}

/**
 * Fill the Hindi twin of each listed field when the caller left it empty, e.g.
 * autoHindi(body, ["title", "description"]) sets body.title_hi / body.description_hi via Bhashini.
 * Only runs when Bhashini is configured; otherwise the row is stored as submitted.
 */
export async function autoHindi<T extends Record<string, any>>(row: T, fields: string[]): Promise<T> {
  if (!bhashiniEnabled()) return row;
  const todo = fields.filter((f) => row[f] && String(row[f]).trim() && !(row[f + "_hi"] && String(row[f + "_hi"]).trim()));
  if (!todo.length) return row;
  const hi = await trMany(todo.map((f) => row[f]), "hi");
  todo.forEach((f, i) => { if (hi[i] && hi[i] !== row[f]) (row as any)[f + "_hi"] = hi[i]; });
  return row;
}
