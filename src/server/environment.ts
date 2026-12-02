import { z } from "zod";

const environmentSchema = z
  .object({
    APP_ENV: z.enum(["local", "test", "preview", "staging", "production"]),
    APP_MODE: z.literal("demo"),
    PAYMENTS_MODE: z.enum(["fake", "sandbox"]),
    EMAIL_MODE: z.literal("demo"),
  })
  .superRefine((config, context) => {
    if (["local", "test", "preview"].includes(config.APP_ENV) && config.PAYMENTS_MODE !== "fake") {
      context.addIssue({
        code: "custom",
        path: ["PAYMENTS_MODE"],
        message: "Local, test and preview environments require fake payments",
      });
    }
  });

export type AppEnvironment = z.infer<typeof environmentSchema>;

/** Validate Worker bindings without exposing their values in error responses. */
export function parseEnvironment(bindings: unknown): AppEnvironment {
  return environmentSchema.parse(bindings);
}
