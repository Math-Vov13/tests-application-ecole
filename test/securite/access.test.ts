import { beforeEach, describe, expect, test } from "bun:test";
import { api, fakeRedis, futureSlot, initDb, registerUser } from "./helpers";

beforeEach(async () => {
  fakeRedis.reset();
  await initDb();
});

const book = (token: string, extra: Record<string, unknown> = {}) =>
  api("/api/bookings", { method: "POST", token, body: { roomId: 1, ...futureSlot(3, 10), ...extra } });

describe("Sécurité — contrôle d'accès", () => {
  test("sans jeton, aucune route de réservation n'est accessible", async () => {
    const results = await Promise.all([
      api("/api/bookings"),
      api("/api/bookings", { method: "POST", body: { roomId: 1, ...futureSlot(3, 10) } }),
      api("/api/bookings/1", { method: "DELETE" }),
    ]);
    expect(results.map((r) => r.status)).toEqual([401, 401, 401]);
  });

  test("un utilisateur ne peut pas annuler la réservation d'un autre (IDOR) et ne la voit pas", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bob");
    const created = await book(alice.token);

    const attack = await api(`/api/bookings/${created.body.booking.id}`, { method: "DELETE", token: bob.token });
    expect(attack.status).toBe(404); // 404 et non 403 : n'avoue pas que la réservation existe

    expect((await api("/api/bookings", { token: bob.token })).body.bookings).toEqual([]);
    expect((await api("/api/bookings", { token: alice.token })).body.bookings[0].status).toBe("confirmed");
  });

  test("le corps de la requête ne permet pas de réserver au nom d'un autre utilisateur", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bob");
    await book(bob.token, { userId: alice.id });

    expect((await api("/api/bookings", { token: alice.token })).body.bookings).toEqual([]);
    expect((await api("/api/bookings", { token: bob.token })).body.bookings).toHaveLength(1);
  });

  test("l'inscription ignore les champs supplémentaires (pas d'élévation de privilèges)", async () => {
    const res = await api("/api/auth/register", {
      method: "POST",
      body: { username: "mallory", email: "m@example.com", password: "motdepasse123", id: 999, isAdmin: true, role: "admin" },
    });
    expect(res.status).toBe(201);
    expect(res.body.user.id).toBe(1);
    expect(Object.keys(await fakeRedis.hgetall("user:1")).sort()).toEqual(
      ["createdAt", "email", "id", "passwordHash", "username"]
    );
  });

  test("l'e-mail est insensible à la casse : pas de doublon de compte via « A@x.com » / « a@x.com »", async () => {
    await api("/api/auth/register", { method: "POST", body: { username: "alice", email: "Alice@Example.com", password: "motdepasse123" } });
    const res = await api("/api/auth/register", { method: "POST", body: { username: "alice2", email: "alice@example.com", password: "motdepasse123" } });
    expect(res.status).toBe(409);
  });
});
