import { expect, test } from "bun:test";
import { fakeRedis } from "../helpers/fakeRedis";
import { redis } from "../../../apps/backend/src/db";

// Ne fait AUCUNE commande Redis : vérifie uniquement l'identité du client.
test("garde-fou : les repositories utilisent le faux Redis, jamais le vrai", () => {
  expect(redis as unknown).toBe(fakeRedis);
});
