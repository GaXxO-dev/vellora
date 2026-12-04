import { deploymentTargets } from "./deployment-targets";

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
  const allowedVars = ["APP_ENV", "APP_MODE", "PAYMENTS_MODE", "EMAIL_MODE"];
  if (Object.keys(vars).some((key) => !allowedVars.includes(key))) {
    throw new Error(`${environment} has unsupported variables`);
  }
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
  if (config.kv_namespaces.length !== 1) {
    throw new Error(`${environment} must not bind additional KV namespaces`);
  }
  for (const key of [
    "r2_buckets",
    "services",
    "workflows",
    "send_email",
    "vectorize",
    "hyperdrive",
    "secrets_store_secrets",
    "ai_search",
    "ai_search_namespaces",
    "agent_memory",
    "pipelines",
    "artifacts",
    "dispatch_namespaces",
    "mtls_certificates",
    "k2",
    "flagship",
  ]) {
    const binding = config[key];
    if (binding !== undefined && (!Array.isArray(binding) || binding.length > 0)) {
      throw new Error(`${environment} has unsupported ${key} bindings`);
    }
  }
  for (const key of ["routes", "route", "triggers", "queues", "durable_objects", "secrets"]) {
    const value = config[key];
    // Wrangler emits empty structural objects, including queues and durable_objects.
    const empty = (item: unknown): boolean =>
      item === undefined ||
      (Array.isArray(item)
        ? item.length === 0
        : typeof item === "object" && item !== null && Object.values(item).every(empty));
    if (!empty(value)) throw new Error(`${environment} has unsupported ${key}`);
  }
  const id = object(sessions[0], `${environment}.SESSION`).id;
  // Format alone cannot prove that a namespace exists or is owner-approved.
  if (typeof id !== "string" || !/^[0-9a-f]{32}$/i.test(id)) {
    throw new Error(`${environment} SESSION requires an explicit KV namespace id`);
  }
  return id.toLowerCase();
}

function validateDatabase(
  value: unknown,
  environment: "preview" | "staging" | "production",
): string {
  const config = object(value, environment);
  if (!Array.isArray(config.d1_databases) || config.d1_databases.length !== 1) {
    throw new Error(`${environment} requires exactly one D1 database`);
  }
  const database = object(config.d1_databases[0], `${environment}.DB`);
  const expectedName = `vellora-${environment}-db`;
  if (
    Object.keys(database).some(
      (key) => !["binding", "database_name", "database_id", "migrations_dir"].includes(key),
    ) ||
    database.binding !== "DB" ||
    database.database_name !== expectedName ||
    (database.migrations_dir !== "drizzle" && database.migrations_dir !== "../../drizzle") ||
    typeof database.database_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(database.database_id) ||
    /^00000000-0000-4000-8000-00000000000[12]$/.test(database.database_id)
  ) {
    throw new Error(`${environment} has an unsupported D1 binding`);
  }
  return database.database_id;
}

function assertDatabases(actual: string[], approved: unknown[]): void {
  if (
    approved.some((value) => typeof value !== "string") ||
    new Set(approved).size !== 3 ||
    actual.some((value, index) => value !== approved[index])
  ) {
    throw new Error("D1 targets do not match the independent approved manifest");
  }
}

export function validatePreviewMigrationConfig(value: unknown, previewId: string): void {
  const config = object(value, "preview migration configuration");
  if (
    Object.keys(config).some(
      (key) =>
        !["$schema", "name", "account_id", "compatibility_date", "d1_databases"].includes(key),
    ) ||
    config.name !== "vellora-preview-migrations" ||
    config.account_id !== "172313ac8b361802ca128d312f4fddb6" ||
    config.compatibility_date !== "2026-11-01" ||
    validateDatabase(config, "preview") !== previewId
  ) {
    throw new Error("Preview migration target mismatch");
  }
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
  if (
    prod.name !== deploymentTargets.workers.production ||
    stage.name !== deploymentTargets.workers.staging
  ) {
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
  assertDatabases(
    [
      validateDatabase(prod, "production"),
      validateDatabase(prod.previews, "preview"),
      validateDatabase(stage, "staging"),
    ],
    [targets.productionD1Id, targets.previewD1Id, targets.stagingD1Id],
  );
}

/**
 * Fail closed on staging configuration additions. This validates only the
 * generated configuration, not the files it references or artifact provenance.
 */
export function validateStagingDeploymentArtifact(
  value: unknown,
  approved: {
    accountId: string;
    sessionId: string;
    previewSessionId: string;
    productionSessionId: string;
    stagingD1Id: string;
    previewD1Id: string;
    productionD1Id: string;
  },
  environment: "staging" | "production" = "staging",
): void {
  const stage = object(value, "staging artifact");
  const allowed = new Set([
    "configPath",
    "userConfigPath",
    "topLevelName",
    "definedEnvironments",
    "targetEnvironment",
    "account_id",
    "compatibility_date",
    "compatibility_flags",
    "jsx_factory",
    "jsx_fragment",
    "rules",
    "name",
    "main",
    "triggers",
    "assets",
    "vars",
    "durable_objects",
    "workflows",
    "migrations",
    "exports",
    "kv_namespaces",
    "cloudchamber",
    "send_email",
    "queues",
    "connect",
    "r2_buckets",
    "d1_databases",
    "vectorize",
    "ai_search_namespaces",
    "ai_search",
    "agent_memory",
    "hyperdrive",
    "services",
    "analytics_engine_datasets",
    "dispatch_namespaces",
    "mtls_certificates",
    "pipelines",
    "k2",
    "secrets_store_secrets",
    "artifacts",
    "unsafe_hello_world",
    "flagship",
    "worker_loaders",
    "ratelimits",
    "vpc_services",
    "vpc_networks",
    "logfwdr",
    "upload_source_maps",
    "observability",
    "python_modules",
    "previews",
    "dev",
    "no_bundle",
  ]);
  if (Object.keys(stage).some((key) => !allowed.has(key))) {
    throw new Error("Staging contains unknown configuration");
  }
  const same = (left: unknown, right: unknown): boolean => {
    if (Array.isArray(left) || Array.isArray(right)) {
      return (
        Array.isArray(left) &&
        Array.isArray(right) &&
        left.length === right.length &&
        left.every((item, index) => same(item, right[index]))
      );
    }
    if (typeof left === "object" && left !== null && typeof right === "object" && right !== null) {
      const a = object(left, "configuration");
      const b = object(right, "expected configuration");
      return (
        Object.keys(a).length === Object.keys(b).length &&
        Object.keys(a).every((key) => Object.hasOwn(b, key) && same(a[key], b[key]))
      );
    }
    return left === right;
  };
  const observability = {
    enabled: true,
    redact_query_string: true,
    logs: { enabled: true, head_sampling_rate: 0.1, invocation_logs: false, persist: true },
    traces: { enabled: false },
  };
  const fixed: ObjectValue = {
    definedEnvironments: ["local", "test", "staging"],
    compatibility_date: "2026-11-01",
    compatibility_flags: [],
    jsx_factory: "React.createElement",
    jsx_fragment: "React.Fragment",
    rules: [{ type: "ESModule", globs: ["**/*.js", "**/*.mjs"] }],
    triggers: {},
    durable_objects: { bindings: [] },
    queues: { producers: [], consumers: [] },
    exports: {},
    cloudchamber: {},
    logfwdr: { bindings: [] },
    upload_source_maps: true,
    observability,
    python_modules: { exclude: ["**/*.pyc"] },
    dev: {
      ip: "localhost",
      local_protocol: "http",
      upstream_protocol: "http",
      enable_containers: true,
      generate_types: false,
    },
  };
  for (const key of [
    "workflows",
    "migrations",
    "send_email",
    "connect",
    "r2_buckets",
    "vectorize",
    "ai_search_namespaces",
    "ai_search",
    "agent_memory",
    "hyperdrive",
    "services",
    "analytics_engine_datasets",
    "dispatch_namespaces",
    "mtls_certificates",
    "pipelines",
    "k2",
    "secrets_store_secrets",
    "artifacts",
    "unsafe_hello_world",
    "flagship",
    "worker_loaders",
    "ratelimits",
    "vpc_services",
    "vpc_networks",
  ])
    fixed[key] = [];
  for (const [key, expected] of Object.entries(fixed)) {
    if (stage[key] !== undefined && !same(stage[key], expected)) {
      throw new Error(`Unsupported staging ${key}`);
    }
  }
  for (const key of ["configPath", "userConfigPath"]) {
    if (
      stage[key] !== undefined &&
      (typeof stage[key] !== "string" ||
        !/^\/[a-zA-Z0-9_./-]+\/wrangler\.jsonc$/.test(stage[key] as string) ||
        (stage[key] as string).split("/").includes(".."))
    ) {
      throw new Error(`Unsupported staging ${key}`);
    }
  }
  if (stage.configPath !== stage.userConfigPath) throw new Error("Mismatched config paths");
  const validId = (id: string) => /^[0-9a-f]{32}$/i.test(id);
  if (
    !validId(approved.accountId) ||
    !validId(approved.sessionId) ||
    !validId(approved.previewSessionId) ||
    !validId(approved.productionSessionId) ||
    new Set(
      [approved.sessionId, approved.previewSessionId, approved.productionSessionId].map((id) =>
        id.toLowerCase(),
      ),
    ).size !== 3 ||
    typeof stage.account_id !== "string" ||
    stage.account_id.toLowerCase() !== approved.accountId.toLowerCase() ||
    stage.name !== deploymentTargets.workers[environment] ||
    stage.topLevelName !== deploymentTargets.workers.production ||
    (environment === "staging"
      ? stage.targetEnvironment !== "staging"
      : stage.targetEnvironment !== undefined) ||
    stage.main !== "entry.mjs" ||
    stage.no_bundle !== true
  ) {
    throw new Error("Staging target does not match the approved manifest");
  }
  const assets = object(stage.assets, "staging.assets");
  if (
    Object.keys(assets).sort().join(",") !== "binding,directory" ||
    assets.binding !== "ASSETS" ||
    assets.directory !== "../client"
  ) {
    throw new Error("Unsupported staging assets");
  }
  const sessionId = validateTarget(stage, environment);
  const previews = object(stage.previews, "staging.previews");
  if (
    Object.keys(previews).some(
      (key) => !["kv_namespaces", "vars", "observability", "d1_databases"].includes(key),
    )
  ) {
    throw new Error("Unsupported preview configuration");
  }
  if (previews.observability !== undefined && !same(previews.observability, observability)) {
    throw new Error("Unsupported preview observability");
  }
  const previewId = validateTarget(previews, "preview");
  if (
    sessionId !==
      (environment === "staging"
        ? approved.sessionId
        : approved.productionSessionId
      ).toLowerCase() ||
    previewId !== approved.previewSessionId.toLowerCase()
  ) {
    throw new Error("SESSION target does not match the approved manifest");
  }
  assertDatabases(
    environment === "staging"
      ? [
          approved.productionD1Id,
          validateDatabase(previews, "preview"),
          validateDatabase(stage, "staging"),
        ]
      : [
          validateDatabase(stage, "production"),
          validateDatabase(previews, "preview"),
          approved.stagingD1Id,
        ],
    [approved.productionD1Id, approved.previewD1Id, approved.stagingD1Id],
  );
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      approved.productionD1Id,
    ) ||
    /^00000000-0000-4000-8000-00000000000[12]$/.test(approved.productionD1Id)
  ) {
    throw new Error("Invalid production D1 target");
  }
  for (const target of [stage, previews]) {
    const namespace = object((target.kv_namespaces as unknown[])[0], "SESSION");
    if (Object.keys(namespace).sort().join(",") !== "binding,id") {
      throw new Error("Unsupported SESSION configuration");
    }
  }
  const empty = (item: unknown): boolean =>
    item === undefined ||
    (Array.isArray(item)
      ? item.length === 0
      : typeof item === "object" && item !== null && Object.values(item).every(empty));
  for (const key of [
    "triggers",
    "durable_objects",
    "workflows",
    "migrations",
    "exports",
    "cloudchamber",
    "send_email",
    "queues",
    "connect",
    "r2_buckets",
    "vectorize",
    "ai_search_namespaces",
    "ai_search",
    "agent_memory",
    "hyperdrive",
    "services",
    "analytics_engine_datasets",
    "dispatch_namespaces",
    "mtls_certificates",
    "pipelines",
    "k2",
    "secrets_store_secrets",
    "artifacts",
    "unsafe_hello_world",
    "flagship",
    "worker_loaders",
    "ratelimits",
    "vpc_services",
    "vpc_networks",
    "logfwdr",
  ]) {
    if (!empty(stage[key])) throw new Error(`Unsupported staging ${key}`);
  }
}
