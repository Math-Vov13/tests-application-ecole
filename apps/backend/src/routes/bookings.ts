import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { db } from "../db";
import { authMiddleware } from "../middleware/auth";
import type { BookingRow, RoomRow } from "../types";
import { zodErrorHook } from "../lib/validation";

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

function serializeBooking(booking: BookingRow & { room_name: string }) {
  return {
    id: booking.id,
    roomId: booking.room_id,
    roomName: booking.room_name,
    startTime: booking.start_time,
    endTime: booking.end_time,
    status: booking.status,
    createdAt: booking.created_at,
  };
}

type Variables = {
  userId: number;
  username: string;
};

export const bookingRoutes = new Hono<{ Variables: Variables }>();

bookingRoutes.use("*", authMiddleware);

bookingRoutes.post("/", zValidator("json", createBookingSchema, zodErrorHook), (c) => {
  const { roomId, startTime, endTime } = c.req.valid("json");
  const userId = c.get("userId");

  const room = db.query("SELECT * FROM rooms WHERE id = ? AND is_active = 1").get(roomId) as
    | RoomRow
    | undefined;

  if (!room) return c.json({ error: "Chambre introuvable" }, 404);

  const conflict = db
    .query(
      `SELECT id FROM bookings
       WHERE room_id = ? AND status = 'confirmed'
       AND start_time < ? AND end_time > ?`
    )
    .get(roomId, endTime, startTime);

  if (conflict) {
    return c.json({ error: "Ce créneau n'est pas disponible pour cette chambre" }, 409);
  }

  const result = db
    .prepare(
      "INSERT INTO bookings (room_id, user_id, start_time, end_time) VALUES (?, ?, ?, ?)"
    )
    .run(roomId, userId, startTime, endTime);

  const booking = db
    .query(
      `SELECT bookings.*, rooms.name as room_name FROM bookings
       JOIN rooms ON rooms.id = bookings.room_id
       WHERE bookings.id = ?`
    )
    .get(Number(result.lastInsertRowid)) as BookingRow & { room_name: string };

  return c.json({ message: "Réservation confirmée", booking: serializeBooking(booking) }, 201);
});

bookingRoutes.get("/", (c) => {
  const userId = c.get("userId");

  const bookings = db
    .query(
      `SELECT bookings.*, rooms.name as room_name FROM bookings
       JOIN rooms ON rooms.id = bookings.room_id
       WHERE bookings.user_id = ?
       ORDER BY start_time DESC`
    )
    .all(userId) as (BookingRow & { room_name: string })[];

  return c.json({ bookings: bookings.map(serializeBooking) });
});

bookingRoutes.delete("/:id", (c) => {
  const userId = c.get("userId");
  const id = Number(c.req.param("id"));

  const booking = db
    .query("SELECT * FROM bookings WHERE id = ? AND user_id = ?")
    .get(id, userId) as BookingRow | undefined;

  if (!booking) return c.json({ error: "Réservation introuvable" }, 404);

  if (booking.status === "cancelled") {
    return c.json({ error: "Cette réservation est déjà annulée" }, 409);
  }

  if (new Date(booking.start_time) <= new Date()) {
    return c.json({ error: "Impossible d'annuler une réservation déjà passée ou en cours" }, 409);
  }

  db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);

  return c.json({ message: "Réservation annulée" });
});
