import { defineMiddleware } from "astro:middleware";

// Astro owns its session context; Hono does not share it. Future guest
// credentials will be resolved independently against D1 by both stacks.
export const onRequest = defineMiddleware((_context, next) => next());
