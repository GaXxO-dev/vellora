import { expect, test } from "@playwright/test";

test("Astro and Hono read the same locally migrated and seeded D1 snapshot", async ({
  request,
}) => {
  const astro = await request.get("/db-smoke");
  const hono = await request.get("/api/db-smoke");
  expect(astro.status()).toBe(200);
  expect(hono.status()).toBe(200);
  const fingerprint = await astro.json();
  expect(fingerprint).toMatchObject({
    version: "catalog-v1",
    hash: expect.stringMatching(/^[0-9a-f]{64}$/),
  });
  expect(await hono.json()).toEqual(fingerprint);
});
