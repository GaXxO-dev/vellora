import { formatSmokeDiagnostic, smokeAccess, SmokeFailure } from "../src/server/access-smoke";

try {
  await smokeAccess(
    process.env.SMOKE_ORIGIN ?? "",
    process.env.ACCESS_TEAM_HOST ?? "",
    process.env.CF_ACCESS_CLIENT_ID ?? "",
    process.env.CF_ACCESS_CLIENT_SECRET ?? "",
    fetch,
    (diagnostic) => console.log(formatSmokeDiagnostic(diagnostic)),
  );
} catch (error) {
  if (!(error instanceof SmokeFailure))
    console.error(
      formatSmokeDiagnostic({ check: "internal", result: "fail", code: "INTERNAL_ERROR" }),
    );
  process.exitCode = 1;
}
