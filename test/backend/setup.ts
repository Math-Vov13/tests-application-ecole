// Exécuté avant chaque fichier de test (voir bunfig.toml).
// 1. Neutralise REDIS_URL : même si un .env pointe vers Redis (Railway),
//    aucun test ne doit pouvoir toucher une vraie base.
// 2. Fixe un secret JWT connu pour pouvoir forger des jetons dans les tests.
// 3. Remplace src/db.ts (qui exporte le client Redis de Bun) par un faux client
//    en mémoire. On mocke notre module et non "bun" : mock.module ne remplace
//    pas fiablement le module natif "bun".
import { mock } from "bun:test";
import { resolve } from "node:path";
import { fakeRedis } from "./helpers/fakeRedis";
import { seedDefaultRooms } from "./helpers/data";

process.env.REDIS_URL = "redis://127.0.0.1:1";
process.env.JWT_SECRET = "test-secret";

mock.module(resolve(import.meta.dir, "../../apps/backend/src/db.ts"), () => ({
  redis: fakeRedis,
  // Même comportement que le vrai initDb : amorce les salles si la base est vide.
  initDb: async () => {
    if ((await fakeRedis.smembers("rooms:ids")).length === 0) await seedDefaultRooms();
  },
}));
