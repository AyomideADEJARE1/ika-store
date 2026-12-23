import { parseNaira } from "../src/price";

export interface Env {
  DB: D1Database;
  /** Optional. If not bound, uploaded photos are stored in D1 (no card needed). */
  MEDIA?: R2Bucket;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Pages secret: the owner's admin password (used when Cloudflare Access is not set up). */
  ADMIN_PASSWORD?: string;
  DEV_ADMIN?: string;
  DEV_ADMIN_EMAIL?: string;
}

export type Fn = PagesFunction<Env, string, { adminEmail?: string }>;

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });

export const bad = (message: string, status = 400) => json({ error: message }, status);

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "item";

export interface ProductRow {
  id: number; slug: string; name: string; category_id: string | null; description: string;
  price: number | null; image: string; featured: number; active: number; in_stock: number; sort: number;
  created_at: string; updated_at: string;
}

export const toProduct = (r: ProductRow) => ({
  id: r.id, slug: r.slug, name: r.name, categoryId: r.category_id, description: r.description,
  price: r.price, image: r.image, featured: !!r.featured, active: !!r.active, inStock: !!r.in_stock,
  sort: r.sort, updatedAt: r.updated_at,
});

export async function readSettings(db: D1Database) {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const out: Record<string, unknown> = {};
  for (const r of results) {
    try { out[r.key] = JSON.parse(r.value); } catch { out[r.key] = r.value; }
  }
  return out;
}

/** Validates and normalises a product body from the admin form. */
export function cleanProduct(b: Record<string, unknown>) {
  const name = String(b.name ?? "").trim();
  if (!name) throw new Error("Name is required");
  if (name.length > 120) throw new Error("Name is too long");
  const parsed = parseNaira(b.price);
  if (!parsed.ok) throw new Error(parsed.error);
  const price = parsed.value;
  const image = String(b.image ?? "").trim();
  if (image && !/^\/(img|media)\//.test(image)) throw new Error("Image must be uploaded through the admin");
  return {
    name,
    categoryId: b.categoryId ? String(b.categoryId) : null,
    description: String(b.description ?? "").trim().slice(0, 1000),
    price,
    image,
    featured: b.featured ? 1 : 0,
    active: b.active === false ? 0 : 1,
    inStock: b.inStock === false ? 0 : 1,
    sort: Number.isFinite(Number(b.sort)) ? Math.round(Number(b.sort)) : 0,
  };
}

/** Deletes an uploaded photo from wherever it is stored. */
export async function deleteMedia(env: Env, key: string) {
  // The card-size copy (<key>.sm.webp, see src/img.ts) goes with it.
  const keys = key.endsWith(".webp") ? [key, key.replace(/\.webp$/, ".sm.webp")] : [key];
  if (env.MEDIA) await env.MEDIA.delete(keys);
  await env.DB.prepare(`DELETE FROM media WHERE key IN (${keys.map(() => "?").join(",")})`).bind(...keys).run();
}
