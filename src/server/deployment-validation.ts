/**
 * Validate the actual generated artifacts, not the source Wrangler configuration.
 * This is a local prerequisite only; it cannot prove account ownership or Access.
 */
type ObjectValue = Record<string, unknown>;

function object(value: unknown, label: string): ObjectValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value as ObjectValue;
}

function validateTarget(value: unknown, environment: "preview" | "staging" | "production"): string {
  const config = object(value, environment);
  const vars = object(config.vars, `${environment}.vars`);
  if (
    vars.APP_ENV !== environment ||
    vars.APP_MODE !== "demo" ||
    vars.EMAIL_MODE !== "demo" ||
    (environment === "preview"
      ? vars.PAYMENTS_MODE !== "fake"
      : vars.PAYMENTS_MODE !== "fake" && vars.PAYMENTS_MODE !== "sandbox")
  ) {
    throw new Error(`${environment} has missing or unsafe modes`);
  }
  if (!Array.isArray(config.kv_namespaces)) {
    throw new Error(`${environment} must explicitly bind SESSION`);
  }
  const sessions = config.kv_namespaces.filter(
    (item: unknown) =>
      typeof item === "object" &&
      item !== null &&
      !Array.isArray(item) &&
      (item as ObjectValue).binding === "SESSION",
  );
  if (sessions.length !== 1) {
    throw new Error(`${environment} must have exactly one SESSION binding`);
  }
  const id = object(sessions[0], `${environment}.SESSION`).id;
  // Format alone cannot prove that a namespace exists or is owner-approved.
  if (typeof id !== "string" || !/^[0-9a-f]{32}$/i.test(id)) {
    throw new Error(`${environment} SESSION requires an explicit KV namespace id`);
  }
  return id.toLowerCase();
}

/** Throws on missing, mis-targeted, unsafe, or shared SESSION configuration. */
export function validateDeploymentArtifacts(
  production: unknown,
  staging: unknown,
  approvedTargets: unknown,
): void {
  const prod = object(production, "production artifact");
  const stage = object(staging, "staging artifact");
  const targets = object(approvedTargets, "approved target manifest");
  for (const [artifact, key] of [
    [prod, "productionAccountId"],
    [stage, "stagingAccountId"],
  ] as const) {
    const account = targets[key];
    if (
      typeof account !== "string" ||
      !/^[0-9a-f]{32}$/i.test(account) ||
      typeof artifact.account_id !== "string" ||
      artifact.account_id.toLowerCase() !== account.toLowerCase()
    ) {
      throw new Error("Generated account target does not match the approved manifest");
    }
  }
  if (prod.name !== "vellora" || stage.name !== "vellora-staging") {
    throw new Error("Generated Worker names do not match production and staging targets");
  }
  const ids = [
    validateTarget(prod, "production"),
    validateTarget(prod.previews, "preview"),
    validateTarget(stage, "staging"),
  ];
  if (new Set(ids).size !== ids.length) {
    throw new Error("Preview, staging and production SESSION namespaces must be distinct");
  }
  for (const [index, key] of [
    "productionSessionId",
    "previewSessionId",
    "stagingSessionId",
  ].entries()) {
    const approved = targets[key];
    if (typeof approved !== "string" || approved.toLowerCase() !== ids[index]) {
      throw new Error("Generated SESSION target does not match the approved manifest");
    }
  }
}
