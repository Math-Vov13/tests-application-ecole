import { redis } from "../db";

export interface RoomRecord {
  id: number;
  name: string;
  capacity: number;
  equipment: string[];
}

function roomKey(id: number) {
  return `room:${id}`;
}

function parseRoom(id: number, data: Record<string, string>): RoomRecord {
  return {
    id,
    name: data.name ?? "",
    capacity: Number(data.capacity ?? 0),
    equipment: data.equipment ? data.equipment.split(",") : [],
  };
}

export async function getRoomById(id: number): Promise<RoomRecord | null> {
  const data = await redis.hgetall(roomKey(id));
  if (!data || Object.keys(data).length === 0 || data.isActive !== "1") return null;
  return parseRoom(id, data);
}

export async function listRooms(filter: { capacity?: number; equipment?: string }): Promise<RoomRecord[]> {
  const ids = await redis.smembers("rooms:ids");

  const rooms = await Promise.all(
    ids.map(async (idStr) => {
      const data = await redis.hgetall(roomKey(Number(idStr)));
      if (!data || Object.keys(data).length === 0 || data.isActive !== "1") return null;
      return parseRoom(Number(idStr), data);
    })
  );

  return rooms
    .filter((room): room is RoomRecord => room !== null)
    .filter((room) => filter.capacity === undefined || room.capacity >= filter.capacity)
    .filter(
      (room) =>
        !filter.equipment || room.equipment.some((item) => item.includes(filter.equipment!))
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}
