import { describe, expect, it } from "vitest";
import { api } from "../../src/server/api/routes";

describe("Hono API in workerd", () => {
  it("handles parallel requests independently with unique request IDs", async () => {
    const responses = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        api.request("http://localhost/api/echo", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: `message ${i}` }),
        }),
      ),
    );
    const ids = responses.map((response) => response.headers.get("x-request-id"));
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(responses.length);
    expect(responses.every((response) => response.status === 200)).toBe(true);
    const bodies = await Promise.all(responses.map((response) => response.json()));
    expect(bodies).toEqual(Array.from({ length: 12 }, (_, i) => ({ message: `message ${i}` })));
  });

  it("rejects unexpected input and returns JSON for missing routes", async () => {
    const invalid = await api.request("http://localhost/api/echo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "hi", workspaceId: "other" }),
    });
    expect(invalid.status).toBe(400);
    const missing = await api.request("http://localhost/api/not-a-route");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("content-type")).toContain("application/json");
  });
});
