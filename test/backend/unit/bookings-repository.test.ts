import { beforeEach, describe, expect, test } from "bun:test";
import { fakeRedis } from "../helpers/fakeRedis";
import { futureSlot } from "../helpers/data";
import {
  cancelBooking,
  createBooking,
  getBookingForUser,
  hasOverlappingBooking,
  listBookingsForUser,
} from "../../../apps/backend/src/repositories/bookings";

beforeEach(() => fakeRedis.reset());

// Réservation de référence : salle 1, dans 3 jours de 10h à 12h (UTC).
const base = () => futureSlot(3, 10, 2);

describe("repositories/bookings — détection de chevauchement", () => {
  test("détecte un créneau qui empiète sur une réservation existante", async () => {
    await createBooking({ roomId: 1, userId: 1, ...base() });
    const overlap = futureSlot(3, 11, 2); // 11h-13h
    expect(await hasOverlappingBooking(1, overlap.startTime, overlap.endTime)).toBe(true);
  });

  test("détecte un créneau entièrement contenu dans une réservation existante", async () => {
    await createBooking({ roomId: 1, userId: 1, ...base() });
    const inside = futureSlot(3, 10, 1); // 10h-11h
    expect(await hasOverlappingBooking(1, inside.startTime, inside.endTime)).toBe(true);
  });

  test("accepte deux créneaux contigus (fin = début suivant)", async () => {
    await createBooking({ roomId: 1, userId: 1, ...base() });
    const after = futureSlot(3, 12, 1); // 12h-13h
    const before = futureSlot(3, 9, 1); // 9h-10h
    expect(await hasOverlappingBooking(1, after.startTime, after.endTime)).toBe(false);
    expect(await hasOverlappingBooking(1, before.startTime, before.endTime)).toBe(false);
  });

  test("ignore les réservations annulées", async () => {
    const booking = await createBooking({ roomId: 1, userId: 1, ...base() });
    await cancelBooking(booking.id);
    expect(await hasOverlappingBooking(1, base().startTime, base().endTime)).toBe(false);
  });

  test("ne tient pas compte des réservations d'une autre salle", async () => {
    await createBooking({ roomId: 2, userId: 1, ...base() });
    expect(await hasOverlappingBooking(1, base().startTime, base().endTime)).toBe(false);
  });
});

describe("repositories/bookings — lecture et propriété", () => {
  test("createBooking attribue des identifiants croissants et le statut « confirmed »", async () => {
    const first = await createBooking({ roomId: 1, userId: 1, ...futureSlot(3, 8) });
    const second = await createBooking({ roomId: 1, userId: 1, ...futureSlot(3, 9) });
    expect(second.id).toBe(first.id + 1);
    expect(first.status).toBe("confirmed");
  });

  test("getBookingForUser renvoie null si la réservation appartient à un autre utilisateur", async () => {
    const booking = await createBooking({ roomId: 1, userId: 1, ...base() });
    expect(await getBookingForUser(booking.id, 2)).toBeNull();
    expect((await getBookingForUser(booking.id, 1))?.id).toBe(booking.id);
  });

  test("listBookingsForUser ne renvoie que les réservations de l'utilisateur, la plus lointaine d'abord", async () => {
    const soon = await createBooking({ roomId: 1, userId: 1, ...futureSlot(2, 9) });
    const later = await createBooking({ roomId: 1, userId: 1, ...futureSlot(5, 9) });
    await createBooking({ roomId: 1, userId: 2, ...futureSlot(4, 9) });

    const list = await listBookingsForUser(1);
    expect(list.map((b) => b.id)).toEqual([later.id, soon.id]);
  });

  test("cancelBooking passe le statut à « cancelled » sans supprimer la réservation", async () => {
    const booking = await createBooking({ roomId: 1, userId: 1, ...base() });
    await cancelBooking(booking.id);
    expect((await getBookingForUser(booking.id, 1))?.status).toBe("cancelled");
  });
});
