# Tests E2E — Selenium

Suite de tests de bout en bout pilotant un vrai navigateur (Chrome via Selenium WebDriver) contre
le frontend EasyBooking (`apps/frontend`) et son backend (`apps/backend` + Redis).

Générée avec le skill [`agent-skills/selenium-skill`](../../agent-skills/selenium-skill/SKILL.md)
(patterns JavaScript : `agent-skills/selenium-skill/reference/javascript-patterns.md`, Page Object
Model : `agent-skills/selenium-skill/reference/page-object-model.md`), adaptée au projet :
runtime/test-runner **Bun** (`bun test`) au lieu de Mocha/Chai, pour rester cohérent avec le reste
du monorepo.

## Prérequis

- Chrome installé localement (Selenium Manager télécharge automatiquement le driver correspondant).
- Le backend et le frontend doivent tourner : `bun run dev` depuis la racine du monorepo.

## Configuration

```sh
cp .env.example .env
```

- `BASE_URL` — URL du frontend à tester (par défaut `http://localhost:5173`).
- `HEADLESS` — `true` (par défaut) pour un Chrome headless, `false` pour voir le navigateur.

## Lancer les tests

Depuis la racine du monorepo :

```sh
bun install
bun run test:e2e
```

Ou directement :

```sh
cd test/selenium
bun test
```

## Structure

- `driver.ts` — fabrique de `WebDriver` (Chrome headless/visible) + config (`BASE_URL`).
- `util.ts` — génération de créneaux horaires (évite les collisions avec les réservations
  laissées par les exécutions précédentes, Redis étant persistant entre les runs).
- `authHelper.ts` — inscription rapide d'un utilisateur de test via l'UI.
- `pages/` — Page Object Model : une classe par page/partie d'UI (`RegisterPage`, `LoginPage`,
  `NavBar`, `RoomsPage`, `RoomDetailPage`, `BookingsPage`), héritant de `BasePage` (attentes
  explicites uniquement — jamais de `sleep`).
- `tests/` — les specs (`bun:test`, style `describe`/`test`/`expect`) :
  - `auth.test.ts` — inscription, doublon rejeté, connexion (succès/échecs), déconnexion.
  - `rooms.test.ts` — liste des chambres, filtres (capacité/équipement), navigation vers le détail,
    accès non authentifié.
  - `booking.test.ts` — réservation, conflit de créneau, annulation.

## Conventions suivies (skill Selenium)

- Locators stables : `By.name`, `By.css` (attributs `href`/classe), jamais de XPath positionnel
  (`//div[3]/span[2]`) — seul un XPath basé sur le **texte visible** est utilisé, pour les
  assertions sur un message (ex. état vide), jamais comme chemin fragile.
- Attentes explicites uniquement (`driver.wait(until...)`), aucun `sleep`/délai fixe.
- `driver.quit()` systématique en `afterAll`.
- Page Object Model : les locators vivent dans les classes `pages/*`, les assertions dans les
  fichiers `tests/*`.
