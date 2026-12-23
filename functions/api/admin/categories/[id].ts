import { Fn, json, bad } from "../../../_lib";

const idOf = (v: string | string[]) => (Array.isArray(v) ? v[0] : v);

export const onRequestPut: Fn = async ({ env, request, params }) => {
  const b = await request.json<{ name?: string; sort?: number }>();
  const name = String(b.name ?? "").trim();
  if (!name) return bad("Name is required");
  const res = await env.DB.prepare("UPDATE categories SET name = ?, sort = COALESCE(?, sort) WHERE id = ?")
    .bind(name, Number.isFinite(Number(b.sort)) ? Number(b.sort) : null, idOf(params.id)).run();
  if (!res.meta.changes) return bad("Category not found", 404);
  return json({ ok: true });
};

export const onRequestDelete: Fn = async ({ env, params }) => {
  const id = idOf(params.id);
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM products WHERE category_id = ?").bind(id).first<{ n: number }>();
  if (n && n.n > 0) return bad(`Move or delete its ${n.n} product(s) first`, 409);
  await env.DB.prepare("DELETE FROM categories WHERE id = ?").bind(id).run();
  return json({ ok: true });
};
