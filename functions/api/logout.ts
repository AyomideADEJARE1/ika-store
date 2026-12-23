import { Fn, json } from "../_lib";
import { cookieHeader } from "../_auth";
export const onRequestPost: Fn = async ({ request }) => json({ ok: true }, 200, { "set-cookie": cookieHeader("", request, 0) });
