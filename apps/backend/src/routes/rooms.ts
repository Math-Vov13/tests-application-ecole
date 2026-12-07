import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getRoomById, listRooms } from "../repositories/rooms";
import { zodErrorHook } from "../lib/validation";

const listQuerySchema = z.object({
  capacity: z.coerce.number().int().positive().optional(),
  equipment: z.string().trim().min(1).optional(),
});

export const roomRoutes = new Hono();

roomRoutes.get("/", zValidator("query", listQuerySchema, zodErrorHook), async (c) => {
  const { capacity, equipment } = c.req.valid("query");
  const rooms = await listRooms({ capacity, equipment });
  return c.json({ rooms });
});

roomRoutes.get("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const room = await getRoomById(id);

  if (!room) return c.json({ error: "Chambre introuvable" }, 404);

  return c.json({ room });
});
