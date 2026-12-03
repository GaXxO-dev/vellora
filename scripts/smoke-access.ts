import { smokeAccess } from "../src/server/access-smoke";

try {
  await smokeAccess(
    process.env.SMOKE_ORIGIN ?? "",
    process.env.ACCESS_TEAM_HOST ?? "",
    process.env.CF_ACCESS_CLIENT_ID ?? "",
    process.env.CF_ACCESS_CLIENT_SECRET ?? "",
  );
  console.log("Access and remote smoke passed.");
} catch {
  // Never print request, response, redirect URL, credentials or exception details.
  console.error("Access or remote smoke failed.");
  process.exitCode = 1;
}
