import { beforeEach, describe, expect, test } from "bun:test";
import { fakeRedis } from "../helpers/fakeRedis";
import { api, registerUser } from "../helpers/api";
import { initDb } from "../../../apps/backend/src/db";

beforeEach(async () => {
  fakeRedis.reset();
  await initDb();
});

const valid = { username: "alice", email: "alice@example.com", password: "motdepasse123" };

describe("API — authentification", () => {
  test("POST /register crée un compte et renvoie un jeton sans exposer le mot de passe", async () => {
    const res = await api("/api/auth/register", { method: "POST", body: valid });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe("Compte créé avec succès");
    expect(res.body.token).toBeString();
    expect(res.body.user).toEqual({ id: 1, username: "alice", email: "alice@example.com" });
    expect(JSON.stringify(res.body)).not.toContain("motdepasse123");
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  test("POST /register stocke un hash du mot de passe, pas le mot de passe en clair", async () => {
    await api("/api/auth/register", { method: "POST", body: valid });
    const stored = await fakeRedis.hgetall("user:1");
    expect(stored.passwordHash).not.toBe("motdepasse123");
    expect(stored.passwordHash).toStartWith("$argon2");
  });

  test("POST /register refuse un e-mail déjà utilisé (409)", async () => {
    await api("/api/auth/register", { method: "POST", body: valid });
    const res = await api("/api/auth/register", {
      method: "POST",
      body: { ...valid, username: "autre" },
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toContain("déjà utilisé");
  });

  test("POST /register refuse un nom d'utilisateur déjà utilisé (409)", async () => {
    await api("/api/auth/register", { method: "POST", body: valid });
    const res = await api("/api/auth/register", {
      method: "POST",
      body: { ...valid, email: "autre@example.com" },
    });
    expect(res.status).toBe(409);
  });

  test("POST /register refuse une adresse e-mail invalide (400)", async () => {
    const res = await api("/api/auth/register", { method: "POST", body: { ...valid, email: "pas-un-email" } });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Adresse e-mail invalide");
  });

  test("POST /register refuse un mot de passe de moins de 8 caractères (400)", async () => {
    const res = await api("/api/auth/register", { method: "POST", body: { ...valid, password: "court" } });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("8 caractères minimum");
  });

  test("POST /register refuse un nom d'utilisateur de moins de 3 caractères (400)", async () => {
    const res = await api("/api/auth/register", { method: "POST", body: { ...valid, username: "ab" } });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("3 caractères minimum");
  });

  test("POST /login connecte un utilisateur inscrit et renvoie un jeton", async () => {
    await api("/api/auth/register", { method: "POST", body: valid });
    const res = await api("/api/auth/login", {
      method: "POST",
      body: { email: valid.email, password: valid.password },
    });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Connexion réussie");
    expect(res.body.token).toBeString();
  });

  test("POST /login refuse un mauvais mot de passe (401)", async () => {
    await api("/api/auth/register", { method: "POST", body: valid });
    const res = await api("/api/auth/login", {
      method: "POST",
      body: { email: valid.email, password: "mauvais-mot-de-passe" },
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("E-mail ou mot de passe incorrect");
  });

  test("POST /login renvoie le même message pour un e-mail inconnu (pas d'énumération de comptes)", async () => {
    const res = await api("/api/auth/login", {
      method: "POST",
      body: { email: "inconnu@example.com", password: "motdepasse123" },
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("E-mail ou mot de passe incorrect");
  });

  test("GET /me renvoie le profil de l'utilisateur authentifié", async () => {
    const user = await registerUser();
    const res = await api("/api/auth/me", { token: user.token });
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: user.id, username: user.username, email: user.email });
  });

  test("GET /me sans jeton est refusé (401)", async () => {
    const res = await api("/api/auth/me");
    expect(res.status).toBe(401);
  });
});
