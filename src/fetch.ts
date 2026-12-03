import type { Fetchable } from "astro";
import { astro, FetchState } from "astro/fetch";
import { env } from "cloudflare:workers";
import { api } from "@/server/api/routes";
import { reportDiagnostic } from "@/server/diagnostics";
import { parseEnvironment } from "@/server/environment";

// The official adapter owns the Worker entrypoint, assets and response finalization.
// The full Astro pipeline remains intact for non-API requests.
export default {
  async fetch(request) {
    let response: Response | undefined;
    try {
      parseEnvironment(env);
    } catch {
      reportDiagnostic("invalid_runtime_configuration");
      response = new Response("Internal server error", { status: 500 });
    }

    if (!response) {
      try {
        const pathname = new URL(request.url).pathname;
        response =
          pathname === "/api" || pathname.startsWith("/api/")
            ? await api.fetch(request, env)
            : await astro(new FetchState(request));
      } catch {
        reportDiagnostic("unexpected_error");
        response = new Response("Internal server error", { status: 500 });
      }
    }

    // Keep Astro's original response: the adapter finalizes Astro cookies after
    // this fetch hook returns. Wrapping it would discard that pending state.
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  },
} satisfies Fetchable;
