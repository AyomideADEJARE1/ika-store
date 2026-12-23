import { Fn, json, bad, toProduct, cleanProduct, deleteMedia, ProductRow } from "../../../_lib";

const idOf = (v: string | string[]) => Number(Array.isArray(v) ? v[0] : v);

export const onRequestPut: Fn = async ({ env, request, params }) => {
  const id = idOf(params.id);
  let p;
  try { p = cleanProduct(await request.json()); } catch (e) { return bad((e as Error).message); }
  const row = await env.DB.prepare(
    `UPDATE products SET name=?, category_id=?, description=?, price=?, image=?, featured=?, active=?, in_stock=?, sort=?,
     updated_at=datetime('now') WHERE id=? RETURNING *`,
  ).bind(p.name, p.categoryId, p.description, p.price, p.image, p.featured, p.active, p.inStock, p.sort, id)
    .first<ProductRow>();
  if (!row) return bad("Product not found", 404);
  return json({ product: toProduct(row) });
};

export const onRequestDelete: Fn = async ({ env, params }) => {
  const id = idOf(params.id);
  const row = await env.DB.prepare("DELETE FROM products WHERE id = ? RETURNING image").bind(id).first<{ image: string }>();
  if (!row) return bad("Product not found", 404);
  // Remove the uploaded photo too, unless another product still uses it.
  if (row.image.startsWith("/media/")) {
    const used = await env.DB.prepare("SELECT 1 FROM products WHERE image = ?").bind(row.image).first();
    if (!used) await deleteMedia(env, row.image.slice("/media/".length));
  }
  return json({ ok: true });
};
