/** Emit only an allowlisted event code; never serialize request or error data. */
export function reportDiagnostic(
  event: "invalid_runtime_configuration" | "unexpected_error",
): void {
  console.error({ event });
}
