import { expect, test } from "@playwright/test";

const astro = "/session-smoke/astro";
const hono = "/api/session-smoke";
const session = "/session-smoke/session";

test("Astro and Hono exchange cookies without collapsing Set-Cookie", async ({ request }) => {
  for (const [issuer, reader] of [
    [astro, hono],
    [hono, astro],
  ]) {
    const issued = await request.post(issuer);
    expect(issued.status()).toBe(200);
    const cookies = issued.headersArray().filter(({ name }) => name.toLowerCase() === "set-cookie");
    expect(cookies).toHaveLength(2);
    expect(cookies.some(({ value }) => value.startsWith("vellora-smoke="))).toBe(true);
    expect(cookies.some(({ value }) => value.startsWith("vellora-smoke-extra="))).toBe(true);
    for (const { value } of cookies) {
      expect(value.toLowerCase()).toContain("httponly");
      expect(value.toLowerCase()).toContain("samesite=lax");
      expect(value.toLowerCase()).toContain("path=/");
    }
    const read = await request.get(reader);
    expect(read.status()).toBe(200);
    expect(await read.json()).toEqual({ status: "valid" });
  }
});

test("missing, malformed and expired smoke cookies are rejected by both stacks", async ({
  request,
}) => {
  for (const path of [astro, hono]) {
    for (const [cookie, status] of [
      ["", "missing"],
      ["vellora-smoke=invalid", "malformed"],
      [`vellora-smoke=1000000000.${"a".repeat(32)}`, "expired"],
    ]) {
      const response = await request.get(path, { headers: { cookie } });
      expect(response.status(), `${path}: ${status}`).toBe(401);
      expect(await response.json()).toEqual({ status });
    }
  }
});

test("browser contexts isolate cookies and Astro Session hints across navigation", async ({
  browser,
  baseURL,
}) => {
  const first = await browser.newContext({ baseURL });
  const second = await browser.newContext({ baseURL });
  try {
    const page = await first.newPage();
    const other = await second.newPage();
    await page.goto("/");
    await other.goto("/");
    expect((await page.request.post(astro)).status()).toBe(200);
    expect((await page.request.post(session)).status()).toBe(200);
    expect(await (await page.request.get(hono)).json()).toEqual({ status: "valid" });
    expect((await other.request.get(hono)).status()).toBe(401);
    expect(await (await other.request.get(session)).json()).toEqual({ hint: null });
    await page.getByRole("link", { name: "El proyecto", exact: true }).click();
    await expect(page).toHaveURL(/\/acerca$/);
    expect(await (await page.request.get(hono)).json()).toEqual({ status: "valid" });
    expect(await (await page.request.get(session)).json()).toEqual({ hint: "astro-only" });
    await page.reload();
    expect(await (await page.request.get(astro)).json()).toEqual({ status: "valid" });
    expect(await (await page.request.get(session)).json()).toEqual({ hint: "astro-only" });
  } finally {
    await first.close();
    await second.close();
  }
});

test("Astro Session round trip remains isolated between browser contexts", async ({
  browser,
  baseURL,
}) => {
  const first = await browser.newContext({ baseURL });
  const second = await browser.newContext({ baseURL });
  try {
    expect((await first.request.post(session)).status()).toBe(200);
    expect(await (await first.request.get(session)).json()).toEqual({ hint: "astro-only" });
    expect(await (await second.request.get(session)).json()).toEqual({ hint: null });
  } finally {
    await first.close();
    await second.close();
  }
});
