import { Fn, json } from "../_lib";
import { cookieHeader, makeSession, safeEqual, SESSION_DAYS } from "../_auth";

const MAX_FAILS = 8;        // per IP
const WINDOW_MIN = 15;      // minutes

/** POST {password} → sets the admin session cookie. Failed tries are limited per IP. */
export const onRequestPost: Fn = async ({ env, request }) => {
  if (!env.ADMIN_PASSWORD) return json({ error: "Admin password is not set yet. See README, step 5." }, 503);
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Bad origin" }, 403);

  const ip = request.headers.get("cf-connecting-ip") || "local";
  const since = `-${WINDOW_MIN} minutes`;
  const fails = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND at > datetime('now', ?)",
  ).bind(ip, since).first<{ n: number }>();
  if ((fails?.n ?? 0) >= MAX_FAILS) return json({ error: `Too many tries. Wait ${WINDOW_MIN} minutes and try again.` }, 429);

  const body = await request.json<{ password?: string }>().catch(() => ({} as { password?: string }));
  if (!(await safeEqual(String(body.password ?? ""), env.ADMIN_PASSWORD))) {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO login_attempts (ip) VALUES (?)").bind(ip),
      env.DB.prepare("DELETE FROM login_attempts WHERE at < datetime('now', '-1 day')"),
    ]);
    await new Promise((r) => setTimeout(r, 600));
    return json({ error: "Wrong password" }, 401);
  }
  await env.DB.prepare("DELETE FROM login_attempts WHERE ip = ?").bind(ip).run();
  return json({ ok: true }, 200, { "set-cookie": cookieHeader(await makeSession(env), request, SESSION_DAYS * 86400) });
};
