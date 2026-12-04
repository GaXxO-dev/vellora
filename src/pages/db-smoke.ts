import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { smokeEnabled } from "../server/session-smoke";
import { readTemplateFingerprint } from "../server/db/smoke";

export const prerender = false;

export const GET: APIRoute = async () => {
  if (!smokeEnabled(env)) return new Response(null, { status: 404 });
  if (!env.DB) return new Response(null, { status: 500 });
  return Response.json(await readTemplateFingerprint(env.DB));
};
