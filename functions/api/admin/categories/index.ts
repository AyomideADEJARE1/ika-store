import { Fn, json, bad, slugify } from "../../../_lib";

export const onRequestGet: Fn = async ({ env }) => {
  const { results } = await env.DB.prepare(
    "SELECT c.id, c.name, c.sort, COUNT(p.id) AS count FROM categories c LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.sort, c.name",
  ).all();
  return json({ categories: results });
};

export const onRequestPost: Fn = async ({ env, request }) => {
  const b = await request.json<{ name?: string }>();
  const name = String(b.name ?? "").trim();
  if (!name) return bad("Name is required");
  const id = slugify(name);
  if (await env.DB.prepare("SELECT 1 FROM categories WHERE id = ?").bind(id).first()) return bad("That category already exists");
  const sort = (await env.DB.prepare("SELECT COALESCE(MAX(sort),0)+1 AS n FROM categories").first<{ n: number }>())?.n ?? 0;
  await env.DB.prepare("INSERT INTO categories (id,name,sort) VALUES (?,?,?)").bind(id, name, sort).run();
  return json({ category: { id, name, sort, count: 0 } }, 201);
};
