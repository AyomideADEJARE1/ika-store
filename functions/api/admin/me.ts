import { Fn, json } from "../../_lib";
import { usesAccess } from "../../_auth";
export const onRequestGet: Fn = async ({ data, env }) =>
  json({ email: data.adminEmail ?? "", mode: env.DEV_ADMIN === "1" ? "dev" : usesAccess(env) ? "access" : "password" });
