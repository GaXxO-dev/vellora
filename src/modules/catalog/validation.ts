import { createSelectSchema } from "drizzle-zod";
import { products } from "@/server/db/schema";

// Only these fields belong to the internal product input. Identity and
// timestamps are supplied by the repository, never by its caller.
export const productInput = createSelectSchema(products, {
  slug: (schema) => schema.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  name: (schema) => schema.trim().min(1).max(200),
  description: (schema) => schema.trim().min(1).max(5000),
}).pick({ slug: true, name: true, description: true, status: true });
