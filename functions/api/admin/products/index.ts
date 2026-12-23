import { Fn, json, bad, toProduct, cleanProduct, slugify, ProductRow } from "../../../_lib";

export const onRequestGet: Fn = async ({ env }) => {
  const { results } = await env.DB.prepare("SELECT * FROM products ORDER BY sort, id").all<ProductRow>();
  return json({ products: results.map(toProduct) });
};

export const onRequestPost: Fn = async ({ env, request }) => {
  let p;
  try { p = cleanProduct(await request.json()); } catch (e) { return bad((e as Error).message); }
  let slug = slugify(p.name);
  const clash = await env.DB.prepare("SELECT 1 FROM products WHERE slug = ?").bind(slug).first();
  if (clash) slug = `${slug}-${Date.now().toString(36)}`;
  const sort = p.sort || ((await env.DB.prepare("SELECT COALESCE(MAX(sort),0)+1 AS n FROM products").first<{ n: number }>())?.n ?? 0);
  const row = await env.DB.prepare(
    `INSERT INTO products (slug,name,category_id,description,price,image,featured,active,in_stock,sort)
     VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING *`,
  ).bind(slug, p.name, p.categoryId, p.description, p.price, p.image, p.featured, p.active, p.inStock, sort)
    .first<ProductRow>();
  return json({ product: toProduct(row!) }, 201);
};
