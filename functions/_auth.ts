import { Env } from "./_lib";

/**
 * Password login (default, card-free): the owner's password is a Pages secret ADMIN_PASSWORD.
 * After login we set an HttpOnly cookie "ika_admin" = "<expiry>.<HMAC-SHA256(expiry)>".
 * The HMAC key is the password itself, so changing the password signs everyone out.
 */
export const COOKIE = "ika_admin";
export const SESSION_DAYS = 14;
const enc = new TextEncoder();

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Constant-time string compare (compares HMACs so lengths always match). */
export async function safeEqual(a: string, b: string) {
  const k = crypto.getRandomValues(new Uint8Array(16)).join(",");
  const [x, y] = await Promise.all([hmac(k, a), hmac(k, b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0 && x.length === y.length;
}

export async function makeSession(env: Env) {
  const exp = String(Date.now() + SESSION_DAYS * 86400_000);
  return `${exp}.${await hmac(env.ADMIN_PASSWORD!, exp)}`;
}

export async function checkSession(env: Env, request: Request) {
  if (!env.ADMIN_PASSWORD) return false;
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = m[1].split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(env.ADMIN_PASSWORD, exp));
}

export function cookieHeader(value: string, request: Request, maxAge: number) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export const usesAccess = (env: Env) => !!(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD);
