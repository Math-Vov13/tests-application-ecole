import { beforeEach, describe, expect, test } from "bun:test";
import { fakeRedis } from "../helpers/fakeRedis";
import { createUser, findUserByEmail, findUserByUsername, getUserById } from "../../../apps/backend/src/repositories/users";

beforeEach(() => fakeRedis.reset());

const alice = { username: "Alice", email: "Alice@Example.com", passwordHash: "hash" };

describe("repositories/users", () => {
  test("createUser attribue des identifiants croissants", async () => {
    const a = await createUser(alice);
    const b = await createUser({ username: "bob", email: "bob@example.com", passwordHash: "hash" });
    expect(b.id).toBe(a.id + 1);
  });

  test("findUserByEmail ignore la casse de l'adresse", async () => {
    const user = await createUser(alice);
    expect((await findUserByEmail("alice@example.com"))?.id).toBe(user.id);
    expect((await findUserByEmail("ALICE@EXAMPLE.COM"))?.id).toBe(user.id);
  });

  test("findUserByUsername ignore la casse du nom", async () => {
    const user = await createUser(alice);
    expect((await findUserByUsername("alice"))?.id).toBe(user.id);
  });

  test("les recherches renvoient null pour un utilisateur inconnu", async () => {
    expect(await findUserByEmail("inconnu@example.com")).toBeNull();
    expect(await findUserByUsername("inconnu")).toBeNull();
    expect(await getUserById(999)).toBeNull();
  });

  test("getUserById restitue les champs enregistrés", async () => {
    const user = await createUser(alice);
    expect(await getUserById(user.id)).toMatchObject({
      id: user.id,
      username: "Alice",
      email: "Alice@Example.com",
      passwordHash: "hash",
    });
  });
});
