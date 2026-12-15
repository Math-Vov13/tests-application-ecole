import type { Context } from "hono";

// Typé sur la forme structurelle plutôt que sur la classe ZodError : zod v4
// expose `$ZodError`, que @hono/zod-validator ne rend pas assignable à `ZodError`.
type ValidationResult = {
  success: boolean;
  error?: { issues: { message: string }[] };
};

export function zodErrorHook(result: ValidationResult, c: Context) {
  if (!result.success && result.error) {
    return c.json({ error: result.error.issues[0]?.message ?? "Données invalides" }, 400);
  }
}
