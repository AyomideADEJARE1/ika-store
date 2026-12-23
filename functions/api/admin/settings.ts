import { Fn, json, bad, readSettings } from "../../_lib";

const ALLOWED = new Set([
  "shop_name", "whatsapp", "phone_display", "email", "address", "maps_query", "ticker",
  "hero_images", "hero_title", "hero_text", "shop_photo", "paystack_enabled",
]);

export const onRequestGet: Fn = async ({ env }) => json({ settings: await readSettings(env.DB) });

export const onRequestPut: Fn = async ({ env, request }) => {
  const body = await request.json<Record<string, unknown>>();
  const entries = Object.entries(body).filter(([k]) => ALLOWED.has(k));
  if (!entries.length) return bad("Nothing to save");
  if (typeof body.whatsapp === "string" && !/^\d{8,15}$/.test(body.whatsapp))
    return bad("WhatsApp number must be digits only in international format, e.g. 2349037853609");
  await env.DB.batch(entries.map(([k, v]) =>
    env.DB.prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .bind(k, JSON.stringify(v))));
  return json({ settings: await readSettings(env.DB) });
};
