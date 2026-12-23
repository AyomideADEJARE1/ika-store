import { Fn, json, bad } from "../../_lib";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;
const MAX_D1 = 1.8 * 1024 * 1024; // D1 rows must stay under 2 MB
const MAX_THUMB = 400 * 1024;

// Upload a product/hero photo to R2 if bound, otherwise to D1. The admin page shrinks photos before sending.
export const onRequestPost: Fn = async ({ env, request }) => {
  const form = await request.formData();
  const file = form.get("file") as unknown;
  if (!file || typeof file === "string" || !(file instanceof File)) return bad("No file sent");
  const ext = TYPES[file.type];
  if (!ext) return bad("Use a JPG, PNG or WebP photo");
  if (file.size > MAX) return bad("Photo is larger than 5 MB");
  const key = `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  // Optional card-size copy, stored next to the photo as <key>.sm.webp (see src/img.ts).
  const t = form.get("thumb") as unknown;
  const thumb = ext === "webp" && t instanceof File && t.type === "image/webp" && t.size <= MAX_THUMB ? t : null;
  const thumbKey = key.replace(/\.webp$/, ".sm.webp");
  if (env.MEDIA) {
    await env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
    if (thumb) await env.MEDIA.put(thumbKey, thumb.stream(), { httpMetadata: { contentType: "image/webp" } });
  } else {
    if (file.size > MAX_D1) return bad("Photo is too large. Please use one under 1.8 MB.");
    const insert = env.DB.prepare("INSERT INTO media (key, content_type, data) VALUES (?,?,?)");
    await env.DB.batch([
      insert.bind(key, file.type, await file.arrayBuffer()),
      ...(thumb ? [insert.bind(thumbKey, "image/webp", await thumb.arrayBuffer())] : []),
    ]);
  }
  return json({ url: `/media/${key}` }, 201);
};
