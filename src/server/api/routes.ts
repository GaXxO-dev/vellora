import { zValidator } from "@hono/zod-validator";
import { Hono, type Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { reportDiagnostic } from "@/server/diagnostics";
import { readTemplateFingerprint } from "@/server/db/smoke";
import { databaseReady } from "@/server/db/readiness";
import { previewKvProbe } from "@/server/preview-kv-probe";
import {
  issueSmokeToken,
  smokeCookie,
  smokeCookieOptions,
  smokeEnabled,
  smokeExtraCookie,
  validateSmokeToken,
} from "@/server/session-smoke";

declare const __VELLORA_PREVIEW_KV_PROBE__: boolean;
declare const __VELLORA_PREVIEW_KV_PROBE_EXPIRES__: number;
declare const __VELLORA_PREVIEW_KV_PROBE_ID__: string;

type ApiEnv = {
  Bindings: Cloudflare.Env;
  Variables: {
    requestId: string;
  };
};

const echoSchema = z
  .object({
    message: z.string().trim().min(1).max(200),
  })
  .strict();

const echoValidationHook = (result: { success: boolean }, c: Context<ApiEnv>) => {
  if (!result.success) {
    return c.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request body",
          requestId: c.get("requestId"),
        },
      },
      400,
    );
  }
};

export const api = new Hono<ApiEnv>()
  .use("*", async (c, next) => {
    c.set("requestId", crypto.randomUUID());
    await next();
    c.header("X-Request-Id", c.get("requestId"));
  })
  .get("/api/health", (c) => c.json({ status: "ok" }, 200))
  .get("/api/readiness", async (c) => {
    if (c.env.APP_ENV === "production") return c.notFound();
    const ready = await databaseReady(c.env.DB);
    return ready ? c.json({ status: "ready" }, 200) : c.json({ status: "unavailable" }, 503);
  })
  .get("/api/preview-kv-probe", async (c) => {
    const status = await previewKvProbe(
      c.env,
      __VELLORA_PREVIEW_KV_PROBE__,
      __VELLORA_PREVIEW_KV_PROBE_EXPIRES__,
      __VELLORA_PREVIEW_KV_PROBE_ID__,
    );
    if (status === "disabled") return c.notFound();
    return status === "ready" ? c.json({ status }, 200) : c.json({ status }, 503);
  })
  .get("/api/db-smoke", async (c) => {
    if (!smokeEnabled(c.env)) return c.notFound();
    if (!c.env.DB) return c.json({ error: "Missing test database" }, 500);
    return c.json(await readTemplateFingerprint(c.env.DB), 200);
  })
  .post("/api/session-smoke", (c) => {
    if (!smokeEnabled(c.env)) return c.notFound();
    const options = smokeCookieOptions(new URL(c.req.url), c.env);
    setCookie(c, smokeCookie, issueSmokeToken(), options);
    setCookie(c, smokeExtraCookie, "hono", options);
    return c.json({ issued: "hono" }, 200);
  })
  .get("/api/session-smoke", (c) => {
    if (!smokeEnabled(c.env)) return c.notFound();
    let value: string | undefined;
    try {
      value = getCookie(c, smokeCookie);
    } catch {
      return c.json({ status: "malformed" }, 401);
    }
    const status = validateSmokeToken(value);
    return status === "valid" ? c.json({ status }, 200) : c.json({ status }, 401);
  })
  .post(
    "/api/echo",
    zValidator<typeof echoSchema, "json", ApiEnv, string, typeof echoValidationHook>(
      "json",
      echoSchema,
      echoValidationHook,
    ),
    (c) => c.json({ message: c.req.valid("json").message }, 200),
  )
  .notFound((c) =>
    c.json(
      {
        error: {
          code: "NOT_FOUND",
          message: "API route not found",
          requestId: c.get("requestId"),
        },
      },
      404,
    ),
  )
  .onError((error, c) => {
    const badRequest = error instanceof HTTPException && error.status === 400;
    if (!badRequest) reportDiagnostic("unexpected_error");
    return c.json(
      {
        error: {
          code: badRequest ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
          message: badRequest ? "Invalid request body" : "Internal server error",
          requestId: c.get("requestId"),
        },
      },
      badRequest ? 400 : 500,
    );
  });

export type AppType = typeof api;
