import { afterAll, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BASE_URL } from "./load";

type Metrics = Record<string, string | number | boolean>;
type Result = { id: string; title: string; ok: boolean; error?: string; metrics: Metrics };

const results: Result[] = [];
const OUT_DIR = process.env.PERF_REPORT_DIR ?? join(import.meta.dir, "../../livrables/preuves");

/**
 * Déclare un test de performance. `fn` remplit l'objet `m` avec ses mesures
 * AVANT de faire ses assertions, pour que les chiffres soient enregistrés même en cas d'échec.
 */
export function perfTest(id: string, title: string, fn: (m: Metrics) => Promise<void>) {
  test(`${id} ${title}`, async () => {
    const metrics: Metrics = {};
    try {
      await fn(metrics);
      results.push({ id, title, ok: true, metrics });
    } catch (error) {
      results.push({ id, title, ok: false, error: error instanceof Error ? error.message : String(error), metrics });
      throw error;
    }
  });
}

afterAll(() => {
  if (results.length === 0) return;
  mkdirSync(OUT_DIR, { recursive: true });
  results.sort((a, b) => a.id.localeCompare(b.id));
  writeFileSync(join(OUT_DIR, "performance-mesures.json"), JSON.stringify({ date: new Date().toISOString(), cible: BASE_URL, results }, null, 2));

  const ok = results.filter((r) => r.ok).length;
  const lines = [
    `# Exécution des tests de performance : ${new Date().toISOString()}`,
    `# Cible : ${BASE_URL} (backend réel, base Redis de test) | résultat : ${ok} OK / ${results.length - ok} KO sur ${results.length}`,
    "",
  ];
  for (const r of results) {
    lines.push(`[${r.ok ? "OK" : "KO"}] ${r.id} ${r.title}`);
    lines.push("     " + Object.entries(r.metrics).map(([k, v]) => `${k}=${v}`).join("  "));
    if (r.error) lines.push("     échec : " + r.error.split("\n")[0]);
  }
  writeFileSync(join(OUT_DIR, "execution-performance.txt"), lines.join("\n") + "\n");
});
