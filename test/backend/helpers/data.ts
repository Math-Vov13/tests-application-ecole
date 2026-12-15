import { fakeRedis } from "./fakeRedis";

/** Date ISO dans `days` jours, à l'heure `hour` (UTC). */
export function futureSlot(days: number, hour: number, durationHours = 1) {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() + days);
  start.setUTCHours(hour, 0, 0, 0);
  const end = new Date(start.getTime() + durationHours * 3_600_000);
  return { startTime: start.toISOString(), endTime: end.toISOString() };
}

export async function seedRoom(
  id: number,
  fields: { name?: string; capacity?: number; equipment?: string; isActive?: number } = {}
) {
  await fakeRedis.hset(`room:${id}`, {
    id,
    name: fields.name ?? `Salle ${id}`,
    capacity: fields.capacity ?? 4,
    equipment: fields.equipment ?? "wifi",
    isActive: fields.isActive ?? 1,
  });
  await fakeRedis.sadd("rooms:ids", String(id));
}

/** Les 4 salles amorcées par le vrai initDb (src/db.ts). */
export async function seedDefaultRooms() {
  await seedRoom(1, { name: "Salle Atlas", capacity: 4, equipment: "ecran,wifi" });
  await seedRoom(2, { name: "Salle Orion", capacity: 8, equipment: "projecteur,wifi,visioconference" });
  await seedRoom(3, { name: "Salle Lagon", capacity: 2, equipment: "wifi" });
  await seedRoom(4, { name: "Salle Everest", capacity: 12, equipment: "projecteur,visioconference,tableau blanc" });
}
