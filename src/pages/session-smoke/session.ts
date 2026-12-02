import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { smokeEnabled } from "../../server/session-smoke";

export const prerender = false;

export const POST: APIRoute = ({ session }) => {
  if (!smokeEnabled(env)) return new Response(null, { status: 404 });
  if (!session) return new Response(null, { status: 503 });
  session.set("vellora-smoke-hint", "astro-only");
  return Response.json({ stored: true });
};

export const GET: APIRoute = async ({ session }) => {
  if (!smokeEnabled(env)) return new Response(null, { status: 404 });
  if (!session) return new Response(null, { status: 503 });
  return Response.json({ hint: (await session.get("vellora-smoke-hint")) ?? null });
};
