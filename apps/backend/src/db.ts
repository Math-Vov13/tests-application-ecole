import { redis } from "bun";

export { redis };

const SEED_ROOMS = [
  { id: 1, name: "Salle Atlas", capacity: 4, equipment: "ecran,wifi" },
  { id: 2, name: "Salle Orion", capacity: 8, equipment: "projecteur,wifi,visioconference" },
  { id: 3, name: "Salle Lagon", capacity: 2, equipment: "wifi" },
  { id: 4, name: "Salle Everest", capacity: 12, equipment: "projecteur,visioconference,tableau blanc" },
] as const;

export async function initDb() {
  const existingIds = await redis.smembers("rooms:ids");
  if (existingIds.length > 0) return;

  for (const room of SEED_ROOMS) {
    await redis.hset(`room:${room.id}`, {
      id: room.id,
      name: room.name,
      capacity: room.capacity,
      equipment: room.equipment,
      isActive: 1,
    });
    await redis.sadd("rooms:ids", String(room.id));
  }
}
