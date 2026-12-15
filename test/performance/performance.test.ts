import { beforeAll, describe, expect } from "bun:test";
import { BASE_URL, PASSWORD, call, freeDay, percentile, pool, registerUser, slotAt, sleep, stats, uniqueId } from "./load";
import { perfTest } from "./report";

// Seuils d'acceptation (feuille « Performance » du plan de test). Le backend tourne en local,
// la base Redis est distante : les temps incluent donc l'aller-retour réseau vers Redis.
const P95_SEQUENTIAL_MS = 500;
const P95_LOAD_MS = 1500;
const P95_LOGIN_MS = 3000;
const P95_BOOKING_MS = 2000;
const P95_BOOKINGS_LIST_MS = 1000;
const P95_MIXED_MS = 2000;

type User = Awaited<ReturnType<typeof registerUser>>;
let users: User[] = [];

beforeAll(async () => {
  const health = await call("/health").catch(() => null);
  if (health?.status !== 200) throw new Error(`Backend injoignable sur ${BASE_URL}. Lancer le backend avant les tests.`);

  const rooms = await call("/api/rooms");
  if (rooms.status !== 200 || rooms.body?.rooms?.length !== 4) {
    throw new Error(`GET /api/rooms doit renvoyer 4 salles (statut ${rooms.status}). Redis est-il joignable et amorcé ?`);
  }

  // 20 comptes prêts pour les scénarios de réservation (non chronométrés ici).
  users = await Promise.all(Array.from({ length: 20 }, () => registerUser()));
}, 120_000);

describe("Performance : lecture", () => {
  perfTest("TC-021", "Temps de réponse : liste des salles (séquentiel)", async (m) => {
    const res = [];
    for (let i = 0; i < 100; i++) res.push(await call("/api/rooms"));
    Object.assign(m, stats(res.map((r) => r.ms)), { erreurs: res.filter((r) => r.status !== 200).length, seuil_p95_ms: P95_SEQUENTIAL_MS });
    expect(res.every((r) => r.status === 200)).toBe(true);
    expect(m.p95_ms as number).toBeLessThan(P95_SEQUENTIAL_MS);
  });

  perfTest("TC-022", "Temps de réponse : détail d'une salle (séquentiel)", async (m) => {
    const res = [];
    for (let i = 0; i < 100; i++) res.push(await call("/api/rooms/1"));
    Object.assign(m, stats(res.map((r) => r.ms)), { erreurs: res.filter((r) => r.status !== 200).length, seuil_p95_ms: P95_SEQUENTIAL_MS });
    expect(res.every((r) => r.status === 200)).toBe(true);
    expect(m.p95_ms as number).toBeLessThan(P95_SEQUENTIAL_MS);
  });

  perfTest("TC-023", "Charge : 50 utilisateurs simultanés sur la liste des salles", async (m) => {
    const start = performance.now();
    const perClient = await Promise.all(
      Array.from({ length: 50 }, async () => {
        const out = [];
        for (let i = 0; i < 10; i++) out.push(await call("/api/rooms"));
        return out;
      })
    );
    const secondes = (performance.now() - start) / 1000;
    const res = perClient.flat();
    const erreurs = res.filter((r) => r.status !== 200).length;
    Object.assign(m, stats(res.map((r) => r.ms)), { erreurs, debit_req_par_s: Math.round(res.length / secondes), seuil_p95_ms: P95_LOAD_MS });
    expect(erreurs).toBe(0);
    expect(m.p95_ms as number).toBeLessThan(P95_LOAD_MS);
  });

  perfTest("TC-024", "Charge : liste filtrée sous concurrence", async (m) => {
    const res = await pool(100, 20, () => call("/api/rooms?capacity=8&equipment=wifi"));
    const erreurs = res.filter((r) => r.status !== 200).length;
    const incoherentes = res.filter((r) => r.status === 200 && (r.body.rooms.length !== 1 || r.body.rooms[0].name !== "Salle Orion")).length;
    Object.assign(m, stats(res.map((r) => r.ms)), { erreurs, reponses_incoherentes: incoherentes, seuil_p95_ms: P95_LOAD_MS });
    expect(erreurs).toBe(0);
    expect(incoherentes).toBe(0);
    expect(m.p95_ms as number).toBeLessThan(P95_LOAD_MS);
  });
});

describe("Performance : comptes", () => {
  perfTest("TC-025", "Charge : inscriptions simultanées (hachage argon2)", async (m) => {
    const start = performance.now();
    const res = await Promise.all(
      Array.from({ length: 20 }, () => {
        const id = uniqueId();
        return call("/api/auth/register", { method: "POST", body: { username: id, email: `${id}@example.com`, password: PASSWORD } });
      })
    );
    const duree_totale_ms = Math.round(performance.now() - start);
    Object.assign(m, stats(res.map((r) => r.ms)), { inscriptions_201: res.filter((r) => r.status === 201).length, duree_totale_ms, seuil_duree_ms: 10_000 });
    expect(res.every((r) => r.status === 201)).toBe(true);
    expect(duree_totale_ms).toBeLessThan(10_000);
  });

  perfTest("TC-026", "Charge : connexions simultanées", async (m) => {
    const user = users[0]!;
    const res = await Promise.all(Array.from({ length: 20 }, () => call("/api/auth/login", { method: "POST", body: { email: user.email, password: user.password } })));
    Object.assign(m, stats(res.map((r) => r.ms)), { connexions_200: res.filter((r) => r.status === 200).length, seuil_p95_ms: P95_LOGIN_MS });
    expect(res.every((r) => r.status === 200)).toBe(true);
    expect(m.p95_ms as number).toBeLessThan(P95_LOGIN_MS);
  });
});

describe("Performance : réservations", () => {
  perfTest("TC-027", "Charge : réservations simultanées sur des créneaux distincts", async (m) => {
    const day = freeDay();
    const res = await Promise.all(
      users.map((user, i) => call("/api/bookings", { method: "POST", token: user.token, body: { roomId: 1, ...slotAt(day, i) } }))
    );
    Object.assign(m, stats(res.map((r) => r.ms)), { reservations_201: res.filter((r) => r.status === 201).length, seuil_p95_ms: P95_BOOKING_MS });
    expect(res.every((r) => r.status === 201)).toBe(true);
    expect(m.p95_ms as number).toBeLessThan(P95_BOOKING_MS);
  });

  perfTest("TC-028", "Concurrence : même créneau demandé par 20 utilisateurs au même instant", async (m) => {
    const slot = slotAt(freeDay(), 9, 2);
    const res = await Promise.all(users.map((user) => call("/api/bookings", { method: "POST", token: user.token, body: { roomId: 2, ...slot } })));
    const acceptees = res.filter((r) => r.status === 201).length;
    const refusees = res.filter((r) => r.status === 409).length;
    Object.assign(m, { reponses_201: acceptees, reponses_409: refusees, autres: res.length - acceptees - refusees, attendu_201: 1, attendu_409: 19 });
    expect(acceptees).toBe(1);
    expect(refusees).toBe(19);
  });

  perfTest("TC-029", "Temps de réponse : liste de 50 réservations", async (m) => {
    const user = users[1]!;
    const day = freeDay();
    const created = await pool(50, 10, (i) =>
      call("/api/bookings", { method: "POST", token: user.token, body: { roomId: 3, ...slotAt(new Date(day.getTime() + Math.floor(i / 24) * 86_400_000), i % 24) } })
    );
    expect(created.every((r) => r.status === 201)).toBe(true);

    const res = [];
    for (let i = 0; i < 20; i++) res.push(await call("/api/bookings", { token: user.token }));
    const tailles = res.map((r) => (r.body?.bookings?.length as number) ?? 0);
    Object.assign(m, stats(res.map((r) => r.ms)), { reservations_listees: Math.min(...tailles), erreurs: res.filter((r) => r.status !== 200).length, seuil_p95_ms: P95_BOOKINGS_LIST_MS });
    expect(res.every((r) => r.status === 200)).toBe(true);
    expect(Math.min(...tailles)).toBeGreaterThanOrEqual(50);
    expect(m.p95_ms as number).toBeLessThan(P95_BOOKINGS_LIST_MS);
  });
});

describe("Performance : charge mixte", () => {
  perfTest("TC-030", "Charge mixte soutenue (200 requêtes sur 10 s)", async (m) => {
    const loginUser = users[2]!;
    const readerToken = users[3]!.token;
    const start = performance.now();

    const pending = Array.from({ length: 200 }, async (_, i) => {
      await sleep(i * 50); // une requête toutes les 50 ms, soit 20 par seconde
      const kind = i % 10;
      if (kind < 5) return call("/api/rooms");
      if (kind < 7) return call(`/api/rooms/${(i % 4) + 1}`);
      if (kind === 7) return call("/api/auth/login", { method: "POST", body: { email: loginUser.email, password: loginUser.password } });
      return call("/api/bookings", { token: readerToken });
    });
    const res = await Promise.all(pending);
    const duree_s = Math.round((performance.now() - start) / 100) / 10;
    const erreurs = res.filter((r) => r.status >= 400).length;
    const taux = Math.round((erreurs / res.length) * 1000) / 10;
    Object.assign(m, stats(res.map((r) => r.ms)), { duree_s, erreurs, taux_erreur_pct: taux, p99_ms: Math.round(percentile(res.map((r) => r.ms), 99)), seuil_p95_ms: P95_MIXED_MS, seuil_erreur_pct: 1 });
    expect(taux).toBeLessThan(1);
    expect(m.p95_ms as number).toBeLessThan(P95_MIXED_MS);
  });
});
