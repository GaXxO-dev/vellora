import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("ClientRouter preserves interaction and sends exactly one RPC per submit after navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let echoRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/echo" && request.method() === "POST") {
      echoRequests += 1;
    }
  });
  // History changes the URL before ClientRouter has fetched and swapped the page.
  // Count completed router navigations so assertions never target the outgoing DOM.
  await page.addInitScript(() => {
    let completed = 0;
    document.addEventListener("astro:page-load", () => {
      document.documentElement.dataset.testPageLoads = String(++completed);
    });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-test-page-loads", "1");
  let pageLoads = 1;
  const waitForRouter = async () => {
    await expect(page.locator("html")).toHaveAttribute("data-test-page-loads", String(++pageLoads));
  };
  for (let i = 0; i < 2; i++) {
    await page.getByRole("link", { name: "El proyecto", exact: true }).click();
    await waitForRouter();
    await expect(page).toHaveURL(/\/acerca$/);
    await expect(page).toHaveTitle(/El proyecto/);
    await page.goBack();
    await waitForRouter();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Espacios para vivir despacio.",
    );
    await page.goForward();
    await waitForRouter();
    await expect(page).toHaveURL(/\/acerca$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Una idea de hogar.");
    const accordion = page.getByRole("button", { name: "¿Se puede comprar en Vellora?" });
    await expect(accordion).toHaveAttribute("aria-expanded", "false");
    await accordion.focus();
    await expect(accordion).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(accordion).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByText("No. Vellora es una tienda ficticia creada como proyecto de portfolio."),
    ).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(accordion).toHaveAttribute("aria-expanded", "false");
    await page.getByLabel("Mensaje").fill(`Prueba ${i}`);
    await page.getByRole("button", { name: "Enviar saludo" }).click();
    await expect(page.getByRole("status")).toHaveText(`Respuesta: Prueba ${i}`);
    expect(echoRequests).toBe(i + 1);
    await page.getByRole("link", { name: "Inicio", exact: true }).click();
    await waitForRouter();
    await expect(page).toHaveURL(/\/$/);
  }
  expect(errors).toEqual([]);
});

test("keyboard, reduced motion and accessibility smoke", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  await page.getByRole("link", { name: "El proyecto", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/acerca$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(
    true,
  );
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("basic navigation works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await page.getByRole("link", { name: "El proyecto", exact: true }).click();
    await expect(page).toHaveURL(/\/acerca$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("built application serves API and SSR without leaking API fallback", async ({ request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok" });
  const missing = await request.get("/api/not-a-route");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["content-type"]).toContain("application/json");
  const page = await request.get("/");
  expect(page.status()).toBe(200);
  const html = await page.text();
  expect(html).toContain("Vellora");
  const notFound = await request.get("/a-page-that-does-not-exist");
  expect(notFound.status()).toBe(404);
  expect(notFound.headers()["content-type"]).toContain("text/html");
  const assets = [...html.matchAll(/(?:src|href)="(\/_astro\/[^"]+)"/g)].map((match) => match[1]);
  expect(assets.length).toBeGreaterThan(0);
  for (const asset of assets) {
    const response = await request.get(asset);
    expect(response.status()).toBe(200);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["cache-control"]).toContain("immutable");
    if (asset.endsWith(".js")) {
      const source = await response.text();
      expect(source).not.toContain("API route not found");
      expect(source).not.toContain("Invalid request body");
    }
  }
  const favicon = await request.get("/favicon.svg");
  expect(favicon.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  expect(favicon.headers()["x-content-type-options"]).toBe("nosniff");
});

test("HTML, API and not-found responses are private and noindex", async ({ request }) => {
  for (const path of ["/", "/acerca", "/api/health", "/api/not-a-route", "/not-a-page"]) {
    const response = await request.get(path);
    expect(response.headers()["x-robots-tag"], path).toBe("noindex, nofollow");
    expect(response.headers()["cache-control"], path).toBe("private, no-store");
    expect(response.headers()["x-content-type-options"], path).toBe("nosniff");
  }
  const invalid = await request.post("/api/echo", { data: { message: "" } });
  expect(invalid.status()).toBe(400);
  expect(invalid.headers()["content-type"]).toContain("application/json");
  expect(invalid.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  expect(invalid.headers()["cache-control"]).toBe("private, no-store");
  expect(invalid.headers()["x-content-type-options"]).toBe("nosniff");
});
