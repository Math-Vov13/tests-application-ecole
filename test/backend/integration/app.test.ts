import { describe, expect, test } from "bun:test";
import { api } from "../helpers/api";

describe("API — application", () => {
  test("GET /health répond « ok »", async () => {
    const res = await api("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  test("une route inconnue renvoie 404 au format JSON", async () => {
    const res = await api("/api/inexistant");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Route introuvable");
  });
});
