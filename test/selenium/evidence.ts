import { test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { WebDriver } from "selenium-webdriver";

// Dossier des captures d'écran (preuves d'exécution du livrable « fiche de tests »).
const SHOT_DIR = process.env.SCREENSHOT_DIR ?? join(import.meta.dir, "../../livrables/preuves/captures");

const counters = new Map<string, number>();

function slug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

/**
 * Remplace `test` : exécute le scénario puis enregistre une capture de la page
 * dans l'état final, qu'il ait réussi ou échoué (suffixe OK / KO dans le nom).
 * Aucune attente ajoutée : la capture est prise juste après les assertions.
 */
export function shotTest(suite: string, getDriver: () => WebDriver) {
  return (name: string, fn: () => Promise<void>, timeout?: number) =>
    test(
      name,
      async () => {
        let passed = false;
        try {
          await fn();
          passed = true;
        } finally {
          try {
            const dir = join(SHOT_DIR, slug(suite));
            mkdirSync(dir, { recursive: true });
            const n = (counters.get(suite) ?? 0) + 1;
            counters.set(suite, n);
            const png = await getDriver().takeScreenshot();
            writeFileSync(join(dir, `${String(n).padStart(2, "0")}-${slug(name)}-${passed ? "OK" : "KO"}.png`), png, "base64");
          } catch {
            // Une capture manquée ne doit jamais faire échouer le test.
          }
        }
      },
      timeout
    );
}
