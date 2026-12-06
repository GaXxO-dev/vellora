import { migrationDigest } from "@/server/db/migration-digest";

console.log(await migrationDigest("drizzle"));
