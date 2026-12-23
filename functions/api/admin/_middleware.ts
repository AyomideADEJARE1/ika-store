import { createRemoteJWKSet, jwtVerify } from "jose";
import { Fn, json } from "../../_lib";
import { checkSession, usesAccess } from "../../_auth";

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/**
 * Guards every /api/admin/* request. Three modes, checked in this order:
 *  1. DEV_ADMIN=1 (only in .dev.vars, local) skips the check.
 *  2. Cloudflare Access, if ACCESS_TEAM_DOMAIN and ACCESS_AUD are set: verify the signed JWT Access adds.
 *  3. Otherwise the password login: a signed session cookie set by /api/login.
 */
export const onRequest: Fn = async (ctx) => {
  const { request, env } = ctx;

  if (request.method !== "GET" && request.method !== "HEAD") {
    // Writes must come from our own admin page.
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Bad origin" }, 403);
  }

  if (env.DEV_ADMIN === "1") {
    ctx.data.adminEmail = env.DEV_ADMIN_EMAIL || "dev@localhost";
    return ctx.next();
  }

  if (usesAccess(env)) {
    const team = env.ACCESS_TEAM_DOMAIN!.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const token = request.headers.get("cf-access-jwt-assertion");
    if (!token) return json({ error: "Not signed in", login: "access" }, 401);
    try {
      let jwks = jwksCache.get(team);
      if (!jwks) {
        jwks = createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
        jwksCache.set(team, jwks);
      }
      const { payload } = await jwtVerify(token, jwks, { issuer: `https://${team}`, audience: env.ACCESS_AUD! });
      ctx.data.adminEmail = String(payload.email ?? "");
      return ctx.next();
    } catch {
      return json({ error: "Invalid or expired login", login: "access" }, 401);
    }
  }

  if (!env.ADMIN_PASSWORD) {
    return json({ error: "Admin password is not set yet. See README, step 5.", login: "unset" }, 503);
  }
  if (!(await checkSession(env, request))) return json({ error: "Please sign in", login: "password" }, 401);
  ctx.data.adminEmail = "Owner";
  return ctx.next();
};
