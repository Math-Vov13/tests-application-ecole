import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { db } from "../db";
import type { RoomRow } from "../types";
import { zodErrorHook } from "../lib/validation";

const listQuerySchema = z.object({
  capacity: z.coerce.number().int().positive().optional(),
  equipment: z.string().trim().min(1).optional(),
});

function serializeRoom(room: RoomRow) {
  return {
    id: room.id,
    name: room.name,
    capacity: room.capacity,
    equipment: room.equipment ? room.equipment.split(",") : [],
  };
}

export const roomRoutes = new Hono();

roomRoutes.get("/", zValidator("query", listQuerySchema, zodErrorHook), (c) => {
  const { capacity, equipment } = c.req.valid("query");

  const conditions = ["is_active = 1"];
  const params: (string | number)[] = [];

  if (capacity !== undefined) {
    conditions.push("capacity >= ?");
    params.push(capacity);
  }

  if (equipment) {
    conditions.push("equipment LIKE ?");
    params.push(`%${equipment}%`);
  }

  const rooms = db
    .query(`SELECT * FROM rooms WHERE ${conditions.join(" AND ")} ORDER BY name`)
    .all(...params) as RoomRow[];

  return c.json({ rooms: rooms.map(serializeRoom) });
});

roomRoutes.get("/:id", (c) => {
  const id = Number(c.req.param("id"));
  const room = db.query("SELECT * FROM rooms WHERE id = ? AND is_active = 1").get(id) as
    | RoomRow
    | undefined;

  if (!room) return c.json({ error: "Chambre introuvable" }, 404);

  return c.json({ room: serializeRoom(room) });
});
