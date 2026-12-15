import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { z } from "zod";
import { zodErrorHook } from "../../../apps/backend/src/lib/validation";

// Le hook est appelé comme le fait @hono/zod-validator : (résultat, contexte).
function runHook(result: Parameters<typeof zodErrorHook>[0]) {
  const app = new Hono();
  app.get("/", async (c) => (await zodErrorHook(result, c)) ?? c.text("suite"));
  return app.request("/");
}

describe("zodErrorHook", () => {
  test("répond 400 avec le message de la première erreur de validation", async () => {
    const parsed = z.object({ email: z.string().email("Adresse e-mail invalide") }).safeParse({ email: "x" });
    const res = await runHook({ success: false, error: parsed.error });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Adresse e-mail invalide" });
  });

  test("n'expose que la première erreur quand il y en a plusieurs", async () => {
    const parsed = z
      .object({ a: z.string("A requis"), b: z.string("B requis") })
      .safeParse({});
    const res = await runHook({ success: false, error: parsed.error });
    expect(((await res.json()) as { error: string }).error).toBe("A requis");
  });

  test("retombe sur « Données invalides » si l'erreur n'a aucun détail", async () => {
    const res = await runHook({ success: false, error: new z.ZodError([]) });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toBe("Données invalides");
  });

  test("ne répond rien quand la validation réussit (la requête continue)", async () => {
    const res = await runHook({ success: true });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("suite");
  });
});
