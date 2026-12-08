import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth";
import { zodErrorHook } from "../lib/validation";
import { getRoomById } from "../repositories/rooms";
import {
  cancelBooking,
  createBooking,
  getBookingForUser,
  hasOverlappingBooking,
  listBookingsForUser,
} from "../repositories/bookings";
import type { BookingRecord } from "../repositories/bookings";

const createBookingSchema = z
  .object({
    roomId: z.coerce.number().int().positive(),
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
  })
  .refine((data) => new Date(data.startTime) < new Date(data.endTime), {
    message: "L'heure de début doit précéder l'heure de fin",
    path: ["endTime"],
  })
  .refine((data) => new Date(data.startTime) > new Date(), {
    message: "Le créneau doit être dans le futur",
    path: ["startTime"],
  });

async function serializeBooking(booking: BookingRecord) {
  const room = await getRoomById(booking.roomId);

  return {
    id: booking.id,
    roomId: booking.roomId,
    roomName: room?.name ?? "Chambre supprimée",
    startTime: booking.startTime,
    endTime: booking.endTime,
    status: booking.status,
    createdAt: booking.createdAt,
  };
}

type Variables = {
  userId: number;
  username: string;
};

export const bookingRoutes = new Hono<{ Variables: Variables }>();

bookingRoutes.use("*", authMiddleware);

bookingRoutes.post("/", zValidator("json", createBookingSchema, zodErrorHook), async (c) => {
  const { roomId, startTime, endTime } = c.req.valid("json");
  const userId = c.get("userId");

  const room = await getRoomById(roomId);
  if (!room) return c.json({ error: "Chambre introuvable" }, 404);

  if (await hasOverlappingBooking(roomId, startTime, endTime)) {
    return c.json({ error: "Ce créneau n'est pas disponible pour cette chambre" }, 409);
  }

  const booking = await createBooking({ roomId, userId, startTime, endTime });

  return c.json({ message: "Réservation confirmée", booking: await serializeBooking(booking) }, 201);
});

bookingRoutes.get("/", async (c) => {
  const userId = c.get("userId");
  const bookings = await listBookingsForUser(userId);

  return c.json({ bookings: await Promise.all(bookings.map(serializeBooking)) });
});

bookingRoutes.delete("/:id", async (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));

  const booking = await getBookingForUser(id, userId);
  if (!booking) return c.json({ error: "Réservation introuvable" }, 404);

  if (booking.status === "cancelled") {
    return c.json({ error: "Cette réservation est déjà annulée" }, 409);
  }

  if (new Date(booking.startTime) <= new Date()) {
    return c.json({ error: "Impossible d'annuler une réservation déjà passée ou en cours" }, 409);
  }

  await cancelBooking(id);

  return c.json({ message: "Réservation annulée" });
});
