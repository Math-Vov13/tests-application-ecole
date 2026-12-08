import { redis } from "bun";

export { redis };

// Bun's redis client doesn't reconnect on its own even with autoReconnect:
// true — it only reconnects when connect() is called explicitly. A proxied
// connection (e.g. Railway's public Redis proxy) can go idle-killed between
// requests, so ping it periodically and reconnect the moment that happens
// instead of waiting for the next real request to hang.
const HEALTH_CHECK_INTERVAL_MS = 30_000;
const RECONNECT_TIMEOUT_MS = 5_000;

let reconnecting = false;

async function reconnectRedis() {
  if (reconnecting) return;
  reconnecting = true;

  try {
    await Promise.race([
      redis.connect(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("connect() timed out")), RECONNECT_TIMEOUT_MS)
      ),
    ]);
    console.log("Redis reconnected");
  } catch (err) {
    console.error("Redis reconnect failed, will retry on next health check:", err);
  } finally {
    reconnecting = false;
  }
}

function startRedisHealthCheck() {
  redis.onclose = (error) => {
    console.warn("Redis connection closed, reconnecting...", error?.message);
    void reconnectRedis();
  };

  setInterval(() => {
    redis.ping().catch(() => reconnectRedis());
  }, HEALTH_CHECK_INTERVAL_MS);
}

const SEED_ROOMS = [
  { id: 1, name: "Salle Atlas", capacity: 4, equipment: "ecran,wifi" },
  { id: 2, name: "Salle Orion", capacity: 8, equipment: "projecteur,wifi,visioconference" },
  { id: 3, name: "Salle Lagon", capacity: 2, equipment: "wifi" },
  { id: 4, name: "Salle Everest", capacity: 12, equipment: "projecteur,visioconference,tableau blanc" },
] as const;

export async function initDb() {
  startRedisHealthCheck();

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
