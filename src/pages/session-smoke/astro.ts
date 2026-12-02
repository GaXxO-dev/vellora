import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import {
  issueSmokeToken,
  smokeCookie,
  smokeCookieOptions,
  smokeEnabled,
  smokeExtraCookie,
  validateSmokeToken,
} from "../../server/session-smoke";

export const prerender = false;

export const POST: APIRoute = ({ cookies, url }) => {
  if (!smokeEnabled(env)) return new Response(null, { status: 404 });
  const options = smokeCookieOptions(url, env);
  cookies.set(smokeCookie, issueSmokeToken(), options);
  cookies.set(smokeExtraCookie, "astro", options);
  return Response.json({ issued: "astro" });
};

export const GET: APIRoute = ({ cookies }) => {
  if (!smokeEnabled(env)) return new Response(null, { status: 404 });
  let value: string | undefined;
  try {
    value = cookies.get(smokeCookie)?.value;
  } catch {
    return Response.json({ status: "malformed" }, { status: 401 });
  }
  const status = validateSmokeToken(value);
  return Response.json({ status }, { status: status === "valid" ? 200 : 401 });
};
