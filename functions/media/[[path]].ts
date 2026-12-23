import { Fn, Env } from "../_lib";

// Serves photos uploaded through the admin page (R2 or D1): /media/<key>
export const onRequestGet: Fn = async ({ env, params }) => {
  const key = Array.isArray(params.path) ? params.path.join("/") : String(params.path ?? "");
  if (!key || key.includes("..")) return new Response("Not found", { status: 404 });
  const found = await serve(env, key);
  if (found) return found;
  // Photos uploaded before card-size copies existed have no "<key>.sm.webp": send the full photo instead.
  if (key.endsWith(".sm.webp")) return (await serve(env, key.replace(/\.sm\.webp$/, ".webp"))) ?? notFound();
  return notFound();
};

const notFound = () => new Response("Not found", { status: 404 });

async function serve(env: Env, key: string): Promise<Response | null> {
  const cache = "public, max-age=31536000, immutable"; // keys are random, files never change
  if (env.MEDIA) {
    const obj = await env.MEDIA.get(key);
    if (obj) {
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set("etag", obj.httpEtag);
      headers.set("cache-control", cache);
      return new Response(obj.body, { headers });
    }
  }
  const row = await env.DB.prepare("SELECT content_type, data FROM media WHERE key = ?").bind(key)
    .first<{ content_type: string; data: ArrayBuffer | number[] }>();
  if (!row) return null;
  return new Response(new Uint8Array(row.data as ArrayBuffer), { headers: { "content-type": row.content_type, "cache-control": cache } });
}
