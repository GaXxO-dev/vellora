import { afterEach, expect, it, vi } from "vitest";
import { reportDiagnostic } from "../../src/server/diagnostics";

afterEach(() => vi.restoreAllMocks());

it("emits only a fixed structured event code", () => {
  const sink = vi.spyOn(console, "error").mockImplementation(() => {});
  reportDiagnostic("invalid_runtime_configuration");
  reportDiagnostic("unexpected_error");
  expect(sink.mock.calls).toEqual([
    [{ event: "invalid_runtime_configuration" }],
    [{ event: "unexpected_error" }],
  ]);
});
