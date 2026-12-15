import { beforeEach, describe, expect, test } from "bun:test";
import { api, fakeRedis, futureSlot, initDb, raw, registerUser } from "./helpers";

beforeEach(async () => {
  fakeRedis.reset();
  await initDb();
});

describe("Sécurité — validation des entrées", () => {
  test("une injection de type NoSQL ({ \"$ne\": null }) à la place de l'e-mail est refusée (400)", async () => {
    await registerUser("alice");
    const res = await api("/api/auth/login", { method: "POST", body: { email: { $ne: null }, password: { $ne: null } } });
    expect(res.status).toBe(400);
  });

  test("un e-mail contenant des caractères de contrôle ou des retours à la ligne est refusé", async () => {
    const res = await api("/api/auth/register", {
      method: "POST",
      body: { username: "pirate", email: "a@example.com\r\nSET user:1 x", password: "motdepasse123" },
    });
    expect(res.status).toBe(400);
  });

  test("une charge XSS dans le nom d'utilisateur est renvoyée telle quelle en JSON, jamais en HTML", async () => {
    const xss = "<script>alert(1)</script>";
    const res = await raw("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: xss, email: "xss@example.com", password: "motdepasse123" }),
    });
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(((await res.json()) as { user: { username: string } }).user.username).toBe(xss);
  });

  test("un JSON malformé donne une erreur 400, pas une erreur serveur 500", async () => {
    const res = await raw("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{ ceci n'est pas du json",
    });
    expect(res.status).toBe(400);
  });

  test("des identifiants de ressource anormaux ne provoquent pas d'erreur serveur", async () => {
    const user = await registerUser();
    const statuses = await Promise.all([
      api("/api/rooms/abc").then((r) => r.status),
      api("/api/rooms/-1").then((r) => r.status),
      api("/api/rooms/1e99").then((r) => r.status),
      api("/api/bookings/abc", { method: "DELETE", token: user.token }).then((r) => r.status),
      api("/api/bookings/../../etc/passwd", { method: "DELETE", token: user.token }).then((r) => r.status),
    ]);
    for (const status of statuses) expect(status).toBeLessThan(500);
  });

  test("un identifiant de salle non entier est refusé à la réservation (400)", async () => {
    const user = await registerUser();
    for (const roomId of ["1abc", 1.5, -1, 0, null]) {
      const res = await api("/api/bookings", { method: "POST", token: user.token, body: { roomId, ...futureSlot(3, 10) } });
      expect(res.status).toBe(400);
    }
  });

  test("un mot de passe démesuré (1 Mo) est refusé et ne monopolise pas le serveur", async () => {
    const res = await api("/api/auth/register", {
      method: "POST",
      body: { username: "gros", email: "gros@example.com", password: "a".repeat(1_000_000) },
    });
    expect(res.status).toBe(400);
  });
});
