import { beforeEach, describe, expect, test } from "bun:test";
import { fakeRedis } from "../helpers/fakeRedis";
import { api } from "../helpers/api";
import { initDb } from "../../../apps/backend/src/db";

beforeEach(async () => {
  fakeRedis.reset();
  await initDb();
});

const names = (body: { rooms: { name: string }[] }) => body.rooms.map((r) => r.name);

describe("API — salles", () => {
  test("GET /rooms liste les 4 salles amorcées, triées par nom, sans authentification", async () => {
    const res = await api("/api/rooms");
    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(["Salle Atlas", "Salle Everest", "Salle Lagon", "Salle Orion"]);
  });

  test("GET /rooms?capacity=8 ne garde que les salles de 8 places ou plus", async () => {
    const res = await api("/api/rooms?capacity=8");
    expect(names(res.body)).toEqual(["Salle Everest", "Salle Orion"]);
  });

  test("GET /rooms?equipment=projecteur ne garde que les salles équipées", async () => {
    const res = await api("/api/rooms?equipment=projecteur");
    expect(names(res.body)).toEqual(["Salle Everest", "Salle Orion"]);
  });

  test("GET /rooms combine les filtres capacité et équipement", async () => {
    const res = await api("/api/rooms?capacity=10&equipment=tableau");
    expect(names(res.body)).toEqual(["Salle Everest"]);
  });

  test("GET /rooms renvoie une liste vide quand aucune salle ne correspond", async () => {
    const res = await api("/api/rooms?capacity=50");
    expect(res.status).toBe(200);
    expect(res.body.rooms).toEqual([]);
  });

  test("GET /rooms refuse une capacité non numérique (400)", async () => {
    const res = await api("/api/rooms?capacity=abc");
    expect(res.status).toBe(400);
  });

  test("GET /rooms/:id renvoie le détail d'une salle", async () => {
    const res = await api("/api/rooms/2");
    expect(res.status).toBe(200);
    expect(res.body.room).toEqual({
      id: 2,
      name: "Salle Orion",
      capacity: 8,
      equipment: ["projecteur", "wifi", "visioconference"],
    });
  });

  test("GET /rooms/:id renvoie 404 pour une salle inexistante", async () => {
    const res = await api("/api/rooms/999");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Chambre introuvable");
  });
});
