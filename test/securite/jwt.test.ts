import { beforeEach, describe, expect, test } from "bun:test";
import { sign } from "hono/jwt";
import { api, b64url, fakeRedis, inOneHour, initDb, registerUser } from "./helpers";

beforeEach(async () => {
  fakeRedis.reset();
  await initDb();
});

describe("Sécurité — jetons JWT", () => {
  test("un jeton « alg: none » (sans signature) est refusé", async () => {
    const forged = `${b64url({ alg: "none", typ: "JWT" })}.${b64url({ sub: 1, username: "x", exp: inOneHour() })}.`;
    expect((await api("/api/auth/me", { token: forged })).status).toBe(401);
  });

  test("un jeton dont la charge utile a été modifiée (usurpation d'identité) est refusé", async () => {
    const victim = await registerUser("victime");
    const attacker = await registerUser("pirate");
    const [header, , signature] = attacker.token.split(".");
    const tampered = `${header}.${b64url({ sub: victim.id, username: victim.username, exp: inOneHour() })}.${signature}`;
    expect((await api("/api/auth/me", { token: tampered })).status).toBe(401);
  });

  test("un jeton signé avec un autre secret est refusé", async () => {
    const forged = await sign({ sub: 1, username: "x", exp: inOneHour() }, "secret-de-l-attaquant", "HS256");
    expect((await api("/api/bookings", { token: forged })).status).toBe(401);
  });

  test("un jeton signé avec un autre algorithme (HS512) est refusé", async () => {
    const forged = await sign({ sub: 1, username: "x", exp: inOneHour() }, "test-secret", "HS512");
    expect((await api("/api/auth/me", { token: forged })).status).toBe(401);
  });

  test("un jeton expiré est refusé", async () => {
    const expired = await sign({ sub: 1, username: "x", exp: Math.floor(Date.now() / 1000) - 10 }, "test-secret", "HS256");
    expect((await api("/api/auth/me", { token: expired })).status).toBe(401);
  });

  test("le jeton émis a une durée de vie limitée (24 h au plus)", async () => {
    const user = await registerUser();
    const payload = JSON.parse(Buffer.from(user.token.split(".")[1]!, "base64url").toString());
    const lifetime = payload.exp - Math.floor(Date.now() / 1000);
    expect(lifetime).toBeGreaterThan(0);
    expect(lifetime).toBeLessThanOrEqual(24 * 3600);
    expect(payload.passwordHash).toBeUndefined();
    expect(JSON.stringify(payload)).not.toContain("@"); // pas d'e-mail dans le jeton
  });
});
