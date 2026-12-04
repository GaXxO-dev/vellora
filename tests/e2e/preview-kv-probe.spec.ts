import { expect, test } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? "14321");

test("opted-in build reads local Preview KV and denies staging and production", async ({
  request,
}) => {
  const preview = await request.get(`http://127.0.0.1:${port + 4}/api/preview-kv-probe`);
  expect(preview.status()).toBe(200);
  expect(await preview.json()).toEqual({ status: "ready" });
  expect(preview.headers()["cache-control"]).toContain("no-store");

  for (const offset of [5, 6]) {
    const response = await request.get(`http://127.0.0.1:${port + offset}/api/preview-kv-probe`);
    expect(response.status()).toBe(404);
  }

  const missing = await request.get(`http://127.0.0.1:${port + 7}/api/preview-kv-probe`);
  expect(missing.status()).toBe(503);
  expect(await missing.json()).toEqual({ status: "unavailable" });
});

test("opted-in build returns 404 over HTTP after its embedded expiry", async ({ request }) => {
  await expect
    .poll(
      async () => (await request.get(`http://127.0.0.1:${port + 8}/api/preview-kv-probe`)).status(),
      { timeout: 30_000 },
    )
    .toBe(404);
});
