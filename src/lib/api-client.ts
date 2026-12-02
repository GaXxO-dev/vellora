import { hc } from "hono/client";
import type { AppType } from "../server/api/routes";

// Safe for browser bundles: the server router is imported only as a type.
export const createApiClient = (origin: string) => hc<AppType>(origin);
