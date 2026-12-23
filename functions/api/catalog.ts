import { Fn, json, readSettings, toProduct, ProductRow } from "../_lib";

// Public: everything the storefront needs in one request.
export const onRequestGet: Fn = async ({ env }) => {
  const [cats, prods, settings] = await Promise.all([
    env.DB.prepare("SELECT id, name, sort FROM categories ORDER BY sort, name").all(),
    env.DB.prepare("SELECT * FROM products WHERE active = 1 ORDER BY featured DESC, sort, id").all<ProductRow>(),
    readSettings(env.DB),
  ]);
  return json(
    { categories: cats.results, products: prods.results.map(toProduct), settings },
    200,
    { "cache-control": "public, max-age=30" },
  );
};
