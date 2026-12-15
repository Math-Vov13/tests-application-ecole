import { beforeEach, describe, expect, test } from "bun:test";
import { fakeRedis } from "../helpers/fakeRedis";
import { futureSlot } from "../helpers/data";
import { api, registerUser } from "../helpers/api";
import { createBooking } from "../../../apps/backend/src/repositories/bookings";
import { initDb } from "../../../apps/backend/src/db";

beforeEach(async () => {
  fakeRedis.reset();
  await initDb();
});

const book = (token: string, roomId: number, slot: { startTime: string; endTime: string }) =>
  api("/api/bookings", { method: "POST", token, body: { roomId, ...slot } });

describe("API — réservations", () => {
  test("POST /bookings confirme une réservation et renvoie le nom de la salle", async () => {
    const user = await registerUser();
    const slot = futureSlot(3, 10, 2);
    const res = await book(user.token, 1, slot);

    expect(res.status).toBe(201);
    expect(res.body.message).toBe("Réservation confirmée");
    expect(res.body.booking).toMatchObject({ roomId: 1, roomName: "Salle Atlas", status: "confirmed", ...slot });
  });

  test("POST /bookings refuse un créneau qui chevauche une réservation existante (409)", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bob");
    await book(alice.token, 1, futureSlot(3, 10, 2));

    const res = await book(bob.token, 1, futureSlot(3, 11, 2));
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Ce créneau n'est pas disponible pour cette chambre");
  });

  test("POST /bookings accepte le même créneau dans une autre salle", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bob");
    await book(alice.token, 1, futureSlot(3, 10, 2));

    const res = await book(bob.token, 2, futureSlot(3, 10, 2));
    expect(res.status).toBe(201);
  });

  test("POST /bookings accepte un créneau qui commence à la fin d'un autre", async () => {
    const user = await registerUser();
    await book(user.token, 1, futureSlot(3, 10, 2));
    const res = await book(user.token, 1, futureSlot(3, 12, 1));
    expect(res.status).toBe(201);
  });

  test("POST /bookings refuse un créneau dans le passé (400)", async () => {
    const user = await registerUser();
    const res = await book(user.token, 1, futureSlot(-2, 10));
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Le créneau doit être dans le futur");
  });

  test("POST /bookings refuse une fin antérieure au début (400)", async () => {
    const user = await registerUser();
    const { startTime, endTime } = futureSlot(3, 10, 2);
    const res = await book(user.token, 1, { startTime: endTime, endTime: startTime });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("L'heure de début doit précéder l'heure de fin");
  });

  test("POST /bookings refuse une date mal formée (400)", async () => {
    const user = await registerUser();
    const res = await book(user.token, 1, { startTime: "demain", endTime: "après-demain" });
    expect(res.status).toBe(400);
  });

  test("POST /bookings renvoie 404 pour une salle inexistante", async () => {
    const user = await registerUser();
    const res = await book(user.token, 999, futureSlot(3, 10));
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Chambre introuvable");
  });

  test("GET /bookings ne liste que les réservations de l'utilisateur connecté", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bob");
    await book(alice.token, 1, futureSlot(3, 10));
    await book(bob.token, 2, futureSlot(3, 10));

    const res = await api("/api/bookings", { token: alice.token });
    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].roomName).toBe("Salle Atlas");
  });

  test("DELETE /bookings/:id annule la réservation, qui reste listée avec le statut « cancelled »", async () => {
    const user = await registerUser();
    const created = await book(user.token, 1, futureSlot(3, 10));
    const id = created.body.booking.id;

    const res = await api(`/api/bookings/${id}`, { method: "DELETE", token: user.token });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Réservation annulée");

    const list = await api("/api/bookings", { token: user.token });
    expect(list.body.bookings[0].status).toBe("cancelled");
  });

  test("après une annulation, le créneau redevient réservable", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bob");
    const slot = futureSlot(3, 10, 2);
    const created = await book(alice.token, 1, slot);
    await api(`/api/bookings/${created.body.booking.id}`, { method: "DELETE", token: alice.token });

    expect((await book(bob.token, 1, slot)).status).toBe(201);
  });

  test("DELETE /bookings/:id refuse d'annuler deux fois la même réservation (409)", async () => {
    const user = await registerUser();
    const created = await book(user.token, 1, futureSlot(3, 10));
    const path = `/api/bookings/${created.body.booking.id}`;
    await api(path, { method: "DELETE", token: user.token });

    const res = await api(path, { method: "DELETE", token: user.token });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Cette réservation est déjà annulée");
  });

  test("DELETE /bookings/:id renvoie 404 pour la réservation d'un autre utilisateur", async () => {
    const alice = await registerUser("alice");
    const bob = await registerUser("bob");
    const created = await book(alice.token, 1, futureSlot(3, 10));

    const res = await api(`/api/bookings/${created.body.booking.id}`, { method: "DELETE", token: bob.token });
    expect(res.status).toBe(404);

    const still = await api("/api/bookings", { token: alice.token });
    expect(still.body.bookings[0].status).toBe("confirmed");
  });

  test("DELETE /bookings/:id refuse d'annuler une réservation déjà commencée (409)", async () => {
    const user = await registerUser();
    // L'API interdit de créer un créneau passé : on l'insère directement.
    const past = futureSlot(-1, 10, 2);
    const booking = await createBooking({ roomId: 1, userId: user.id, ...past });

    const res = await api(`/api/bookings/${booking.id}`, { method: "DELETE", token: user.token });
    expect(res.status).toBe(409);
  });

  test("toutes les routes /bookings exigent une authentification (401)", async () => {
    expect((await api("/api/bookings")).status).toBe(401);
    expect((await api("/api/bookings", { method: "POST", body: {} })).status).toBe(401);
    expect((await api("/api/bookings/1", { method: "DELETE" })).status).toBe(401);
  });
});
