import { beforeEach, describe, expect, test } from "bun:test";
import { fakeRedis } from "../helpers/fakeRedis";
import { seedRoom } from "../helpers/data";
import { getRoomById, listRooms } from "../../../apps/backend/src/repositories/rooms";

beforeEach(async () => {
  fakeRedis.reset();
  await seedRoom(1, { name: "Salle Atlas", capacity: 4, equipment: "ecran,wifi" });
  await seedRoom(2, { name: "Salle Orion", capacity: 8, equipment: "projecteur,wifi,visioconference" });
  await seedRoom(3, { name: "Salle Lagon", capacity: 2, equipment: "wifi" });
});

const names = (rooms: { name: string }[]) => rooms.map((r) => r.name);

describe("repositories/rooms", () => {
  test("getRoomById transforme la liste d'équipements en tableau", async () => {
    const room = await getRoomById(2);
    expect(room).toEqual({
      id: 2,
      name: "Salle Orion",
      capacity: 8,
      equipment: ["projecteur", "wifi", "visioconference"],
    });
  });

  test("getRoomById renvoie null pour une salle inexistante", async () => {
    expect(await getRoomById(999)).toBeNull();
  });

  test("getRoomById renvoie null pour une salle désactivée", async () => {
    await seedRoom(4, { isActive: 0 });
    expect(await getRoomById(4)).toBeNull();
  });

  test("listRooms trie les salles par nom", async () => {
    expect(names(await listRooms({}))).toEqual(["Salle Atlas", "Salle Lagon", "Salle Orion"]);
  });

  test("listRooms filtre par capacité minimale (>=)", async () => {
    expect(names(await listRooms({ capacity: 4 }))).toEqual(["Salle Atlas", "Salle Orion"]);
  });

  test("listRooms filtre par équipement", async () => {
    expect(names(await listRooms({ equipment: "projecteur" }))).toEqual(["Salle Orion"]);
  });

  test("listRooms combine capacité et équipement", async () => {
    expect(names(await listRooms({ capacity: 3, equipment: "wifi" }))).toEqual(["Salle Atlas", "Salle Orion"]);
  });

  test("listRooms exclut les salles désactivées", async () => {
    await seedRoom(4, { name: "Salle Fermée", isActive: 0 });
    expect(names(await listRooms({}))).not.toContain("Salle Fermée");
  });
});
