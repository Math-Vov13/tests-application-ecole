// Petit client de charge : requêtes HTTP chronométrées, concurrence limitée, statistiques.
export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

export type Res = { status: number; ms: number; body: any };

export async function call(
  path: string,
  { method = "GET", token, body }: { method?: string; token?: string; body?: unknown } = {}
): Promise<Res> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const start = performance.now();
  const res = await fetch(BASE_URL + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const ms = performance.now() - start;
  let parsed: any = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }
  return { status: res.status, ms, body: parsed };
}

/** Exécute `total` tâches, au plus `concurrency` à la fois. Résultats dans l'ordre des tâches. */
export async function pool<T>(total: number, concurrency: number, task: (index: number) => Promise<T>): Promise<T[]> {
  const results: T[] = new Array(total);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, total) }, async () => {
    while (next < total) {
      const index = next++;
      results[index] = await task(index);
    }
  });
  await Promise.all(workers);
  return results;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, rank)] ?? 0;
}

export function stats(values: number[]) {
  const round = (n: number) => Math.round(n);
  return {
    n: values.length,
    min_ms: round(Math.min(...values)),
    median_ms: round(percentile(values, 50)),
    p95_ms: round(percentile(values, 95)),
    max_ms: round(Math.max(...values)),
  };
}

// ---- Données de test uniques (la base Redis de test persiste entre deux exécutions) ----

let counter = 0;
export function uniqueId(): string {
  counter += 1;
  return `perf${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}${counter}`;
}

export const PASSWORD = "motdepasse123";

export async function registerUser() {
  const id = uniqueId();
  const email = `${id}@example.com`;
  const res = await call("/api/auth/register", { method: "POST", body: { username: id, email, password: PASSWORD } });
  if (res.status !== 201) throw new Error(`Inscription impossible (${res.status}) : ${JSON.stringify(res.body)}`);
  return { id, email, password: PASSWORD, token: res.body.token as string, ms: res.ms };
}

/** Jour (ISO, minuit UTC) très lointain et tiré au hasard : évite les créneaux déjà pris par une exécution précédente. */
export function freeDay(): Date {
  const day = new Date();
  day.setUTCDate(day.getUTCDate() + 400 + Math.floor(Math.random() * 20000));
  day.setUTCHours(0, 0, 0, 0);
  return day;
}

/** Créneau d'une heure : `hourOffset` heures après minuit du jour donné. */
export function slotAt(day: Date, hourOffset: number, durationHours = 1) {
  const start = new Date(day.getTime() + hourOffset * 3_600_000);
  const end = new Date(start.getTime() + durationHours * 3_600_000);
  return { startTime: start.toISOString(), endTime: end.toISOString() };
}
