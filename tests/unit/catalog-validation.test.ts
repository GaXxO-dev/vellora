import { describe, expect, it } from "vitest";
import { productInput } from "@/modules/catalog/validation";

const valid = { slug: "mesa-roble", name: " Mesa ", description: " Roble ", status: "draft" };

describe("internal product input", () => {
  it("trims text and strips fields controlled by the server", () => {
    expect(
      productInput.parse({ ...valid, id: "injected", workspaceId: "other", createdAt: 1 }),
    ).toEqual({ slug: "mesa-roble", name: "Mesa", description: "Roble", status: "draft" });
  });

  it.each([
    { slug: "" },
    { slug: "Mesa" },
    { slug: "a".repeat(121) },
    { name: "  " },
    { name: "a".repeat(201) },
    { description: " " },
    { description: "a".repeat(5001) },
    { status: "invalid" },
    { status: undefined },
  ])("rejects invalid input %o", (invalid) => {
    expect(productInput.safeParse({ ...valid, ...invalid }).success).toBe(false);
  });

  it.each(["draft", "published", "archived"])("accepts status %s", (status) => {
    expect(productInput.safeParse({ ...valid, status }).success).toBe(true);
  });
});
