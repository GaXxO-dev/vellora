import { expect, test } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? "14321");

test("production build disables smoke endpoints and remains private and noindex", async ({
  request,
}) => {
  const origin = `http://127.0.0.1:${port + 1}`;
  for (const path of ["/session-smoke/astro", "/session-smoke/session", "/api/session-smoke"]) {
    for (const method of ["GET", "POST"]) {
      const response = await request.fetch(`${origin}${path}`, { method });
      expect(response.status(), `${method} ${path}`).toBe(404);
      expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      expect(response.headers()["cache-control"]).toContain("no-store");
      expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    }
  }
});

test("invalid Worker bindings fail closed before SSR or API handling", async ({ request }) => {
  const origin = `http://127.0.0.1:${port + 2}`;
  for (const path of ["/", "/api/health"]) {
    const response = await request.get(`${origin}${path}`);
    expect(response.status()).toBe(500);
    expect(await response.text()).toBe("Internal server error");
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  }
});
