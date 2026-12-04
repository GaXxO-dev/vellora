import { migrationDigest } from "../src/server/db/migration-digest";

console.log(await migrationDigest("drizzle"));
