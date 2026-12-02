import { describe, expect, it } from "vitest";
import { api } from "./routes";

describe("bootstrap API", () => {
  it("returns health and a request id", async () => {
    const response = await api.request("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("validates echo input", async () => {
    const response = await api.request("/api/echo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: " Vellora " }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: "Vellora" });
  });

  it.each(["{}", '{"message":""}', "{"])("rejects invalid JSON body %s", async (body) => {
    const response = await api.request("/api/echo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });
    expect(response.status).toBe(400);
    const result = (await response.json()) as { error: { code: string; requestId: string } };
    expect(result.error.code).toBe("VALIDATION_ERROR");
    expect(result.error.requestId).toBe(response.headers.get("x-request-id"));
  });

  it("returns a JSON 404 for unknown API routes", async () => {
    const response = await api.request("/api/missing");
    expect(response.status).toBe(404);
    const result = (await response.json()) as { error: { code: string; requestId: string } };
    expect(result.error.code).toBe("NOT_FOUND");
    expect(result.error.requestId).toBe(response.headers.get("x-request-id"));
  });
});
