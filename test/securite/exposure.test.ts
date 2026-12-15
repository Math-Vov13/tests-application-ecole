import { beforeEach, describe, expect, test } from "bun:test";
import { api, fakeRedis, initDb, raw, registerUser } from "./helpers";

beforeEach(async () => {
  fakeRedis.reset();
  await initDb();
});

describe("Sécurité — exposition d'informations et abus", () => {
  test("aucune réponse de l'API ne contient le mot de passe ni son hash", async () => {
    const user = await registerUser();
    const responses = [
      await api("/api/auth/login", { method: "POST", body: { email: user.email, password: user.password } }),
      await api("/api/auth/me", { token: user.token }),
      await api("/api/bookings", { token: user.token }),
    ];
    for (const res of responses) {
      const text = JSON.stringify(res.body);
      expect(text).not.toContain(user.password);
      expect(text).not.toContain("argon2");
      expect(text).not.toContain("passwordHash");
    }
  });

  test("le mot de passe est stocké haché (argon2), jamais en clair", async () => {
    const user = await registerUser();
    const stored = await fakeRedis.hgetall(`user:${user.id}`);
    expect(stored.passwordHash).not.toBe(user.password);
    expect(stored.passwordHash).toStartWith("$argon2");
  });

  test("la connexion ne révèle pas si un e-mail existe (même réponse pour compte inconnu et mauvais mot de passe)", async () => {
    const user = await registerUser();
    const wrongPassword = await api("/api/auth/login", { method: "POST", body: { email: user.email, password: "faux-mot-de-passe" } });
    const unknownUser = await api("/api/auth/login", { method: "POST", body: { email: "inconnu@example.com", password: "faux-mot-de-passe" } });
    expect(wrongPassword.status).toBe(unknownUser.status);
    expect(wrongPassword.body).toEqual(unknownUser.body);
  });

  test("une erreur interne ne divulgue ni trace d'appel ni détail technique", async () => {
    const original = fakeRedis.smembers.bind(fakeRedis);
    fakeRedis.smembers = async () => {
      throw new Error("ECONNREFUSED redis://secret-host:6379");
    };
    const res = await raw("/api/rooms");
    fakeRedis.smembers = original;

    const text = await res.text();
    expect(res.status).toBe(500);
    expect(text).not.toContain("secret-host");
    expect(text).not.toContain("ECONNREFUSED");
    expect(text).not.toContain(" at ");
  });

  test("le brute force sur la connexion est freiné (HTTP 429 après des échecs répétés)", async () => {
    const user = await registerUser();
    const attempts = await Promise.all(
      Array.from({ length: 30 }, () =>
        api("/api/auth/login", { method: "POST", body: { email: user.email, password: "mauvais-mot-de-passe" } })
      )
    );
    expect(attempts.some((r) => r.status === 429)).toBe(true);
  });

  test("la politique CORS n'autorise pas n'importe quelle origine (pas de « * »)", async () => {
    const res = await raw("/api/rooms", { headers: { Origin: "https://site-malveillant.example" } });
    expect(res.headers.get("access-control-allow-origin")).not.toBe("*");
  });

  test("les réponses portent l'en-tête de sécurité X-Content-Type-Options: nosniff", async () => {
    const res = await raw("/api/rooms");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
