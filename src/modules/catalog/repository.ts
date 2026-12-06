import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/server/db/client";
import { products } from "@/server/db/schema";
import { productInput } from "./validation";

// Internal test/integration context only: this is not authenticated identity.
// Phase 2 must create it exclusively from a server-resolved actor and workspace.
export type TrustedWorkspaceContext = Readonly<{ db: Database; workspaceId: string }>;

const uuid = z.uuid();

function scope(context: TrustedWorkspaceContext) {
  if (!context?.db) throw new Error("Trusted workspace context is required");
  return uuid.parse(context.workspaceId);
}

export async function listProducts(context: TrustedWorkspaceContext) {
  const workspaceId = scope(context);
  return context.db.select().from(products).where(eq(products.workspaceId, workspaceId));
}

export async function createProduct(
  context: TrustedWorkspaceContext,
  value: z.input<typeof productInput>,
) {
  const workspaceId = scope(context);
  const data = productInput.parse(value);
  const now = Date.now();
  const id = crypto.randomUUID();
  await context.db
    .insert(products)
    .values({ ...data, id, workspaceId, createdAt: now, updatedAt: now });
  return id;
}

export async function updateProduct(
  context: TrustedWorkspaceContext,
  id: string,
  value: z.input<typeof productInput>,
) {
  const workspaceId = scope(context);
  return context.db
    .update(products)
    .set({ ...productInput.parse(value), updatedAt: Date.now() })
    .where(and(eq(products.workspaceId, workspaceId), eq(products.id, uuid.parse(id))))
    .run();
}

export async function deleteProduct(context: TrustedWorkspaceContext, id: string) {
  const workspaceId = scope(context);
  return context.db
    .delete(products)
    .where(and(eq(products.workspaceId, workspaceId), eq(products.id, uuid.parse(id))))
    .run();
}
