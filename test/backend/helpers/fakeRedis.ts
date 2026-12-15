// Faux client Redis en mémoire : implémente uniquement les commandes utilisées
// par les repositories (hash, set, string, compteur). Remplace `redis` de "bun"
// pour que les tests soient déterministes et n'atteignent jamais une vraie base.
export class FakeRedis {
  private strings = new Map<string, string>();
  private hashes = new Map<string, Record<string, string>>();
  private sets = new Map<string, Set<string>>();
  onclose: ((error?: Error) => void) | null = null;

  async connect() {}
  async ping() {
    return "PONG";
  }

  async get(key: string) {
    return this.strings.get(key) ?? null;
  }
  async set(key: string, value: string) {
    this.strings.set(key, String(value));
    return "OK";
  }
  async incr(key: string) {
    const next = Number(this.strings.get(key) ?? 0) + 1;
    this.strings.set(key, String(next));
    return next;
  }

  async hset(key: string, fields: Record<string, unknown>) {
    const hash = this.hashes.get(key) ?? {};
    for (const [field, value] of Object.entries(fields)) hash[field] = String(value);
    this.hashes.set(key, hash);
    return Object.keys(fields).length;
  }
  async hgetall(key: string) {
    return { ...(this.hashes.get(key) ?? {}) };
  }

  async sadd(key: string, member: string) {
    const set = this.sets.get(key) ?? new Set<string>();
    set.add(member);
    this.sets.set(key, set);
    return 1;
  }
  async smembers(key: string) {
    return [...(this.sets.get(key) ?? [])];
  }

  /** Vide toute la base (isolation entre tests). */
  reset() {
    this.strings.clear();
    this.hashes.clear();
    this.sets.clear();
  }
}

export const fakeRedis = new FakeRedis();
