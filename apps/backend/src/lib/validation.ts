import type { Context } from "hono";
import type { ZodError } from "zod";

export function zodErrorHook(result: { success: boolean; error?: ZodError }, c: Context) {
  if (!result.success && result.error) {
    return c.json({ error: result.error.issues[0]?.message ?? "Données invalides" }, 400);
  }
}
