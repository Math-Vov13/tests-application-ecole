import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { sign } from "hono/jwt";
import { authMiddleware } from "../../../apps/backend/src/middleware/auth";
import { JWT_SECRET } from "../../../apps/backend/src/config";

// Mini-application : le middleware est testé seul, sans routes ni Redis.
const app = new Hono<{ Variables: { userId: number; username: string } }>();
app.get("/protected", authMiddleware, (c) =>
  c.json({ userId: c.get("userId"), username: c.get("username") })
);

const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;
const call = (headers: Record<string, string> = {}) =>
  app.request("/protected", { headers });

describe("authMiddleware", () => {
  test("refuse une requête sans en-tête Authorization (401)", async () => {
    const res = await call();
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("Authentification requise");
  });

  test("refuse un en-tête qui n'est pas de type Bearer (401)", async () => {
    const res = await call({ Authorization: "Basic dXNlcjpwYXNz" });
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("Authentification requise");
  });

  test("refuse un jeton malformé (401)", async () => {
    const res = await call({ Authorization: "Bearer pas-un-jwt" });
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("Jeton invalide ou expiré");
  });

  test("refuse un jeton signé avec un autre secret (401)", async () => {
    const forged = await sign({ sub: 1, username: "eve", exp: inOneHour() }, "autre-secret", "HS256");
    const res = await call({ Authorization: `Bearer ${forged}` });
    expect(res.status).toBe(401);
  });

  test("refuse un jeton expiré (401)", async () => {
    const expired = await sign(
      { sub: 1, username: "alice", exp: Math.floor(Date.now() / 1000) - 60 },
      JWT_SECRET,
      "HS256"
    );
    const res = await call({ Authorization: `Bearer ${expired}` });
    expect(res.status).toBe(401);
    expect(((await res.json()) as { error: string }).error).toBe("Jeton invalide ou expiré");
  });

  test("accepte un jeton valide et expose userId / username au handler", async () => {
    const token = await sign({ sub: 42, username: "alice", exp: inOneHour() }, JWT_SECRET, "HS256");
    const res = await call({ Authorization: `Bearer ${token}` });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: 42, username: "alice" });
  });
});
