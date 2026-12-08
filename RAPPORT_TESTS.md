# Rapport de tests — EasyBooking

Ce rapport couvre les tests effectués sur le monorepo (`apps/backend` en Hono/Bun/Redis, `apps/frontend` en SvelteKit) au cours du développement.

## Résumé exécutif

| Catégorie | Outil | Fichiers touchés | Résultat |
|---|---|---|---|
| Vérification de types — backend | `tsc --noEmit` | `apps/backend/tsconfig.json`, `apps/backend/src/**` | ✅ 0 erreur |
| Vérification de types — frontend | `svelte-check` (`bun run check`) | `apps/frontend/tsconfig.json`, `apps/frontend/src/**` | ✅ 0 erreur |
| Vérification de types — suite E2E | `tsc --noEmit` | `test/selenium/tsconfig.json`, `test/selenium/**/*.ts` | ✅ 0 erreur |
| Tests manuels de l'API (curl) | — | `apps/backend/src/routes/*.ts`, `apps/backend/src/repositories/*.ts`, `apps/backend/src/db.ts`, `apps/backend/src/middleware/auth.ts` | ✅ tous les scénarios validés (2 phases : SQLite puis Redis) |
| Tests end-to-end automatisés | Selenium WebDriver + `bun test` | `test/selenium/tests/*.ts`, `test/selenium/pages/*.ts`, `test/selenium/driver.ts`, `test/selenium/util.ts`, `test/selenium/authHelper.ts`, `test/selenium/warmup.ts` — bugs corrigés dans `apps/frontend/src/routes/+page.svelte`, `apps/frontend/src/routes/+page.server.ts`, `apps/frontend/src/routes/register/+page.svelte`, `apps/frontend/src/routes/login/+page.svelte` | ✅ 16/16 (confirmé sur plusieurs exécutions consécutives) |
| Build Docker | `docker compose config` | `docker-compose.yml`, `apps/backend/Dockerfile`, `apps/backend/.dockerignore` | ⚠️ syntaxe validée uniquement — build réel non exécuté (daemon Docker indisponible sur la machine) |
| Tests unitaires isolés, performance, sécurité | — | — | ❌ non réalisés à ce stade |

## 1. Vérification de types statique

Exécutée après chaque changement de code significatif :

```sh
cd apps/backend && bunx tsc --noEmit -p tsconfig.json       # 0 erreur
cd apps/frontend && bun run check                            # svelte-kit sync + svelte-check — 0 erreur
cd test/selenium && bunx tsc --noEmit -p tsconfig.json       # 0 erreur
```

## 2. Tests manuels de l'API (curl)

Deux campagnes, avant et après la migration du stockage de `bun:sqlite` vers Redis (Railway) :

- Inscription (`POST /api/auth/register`) — succès, puis rejet d'un e-mail/nom d'utilisateur en doublon (409).
- Connexion (`POST /api/auth/login`) — succès, puis rejet mot de passe/identifiants invalides (401).
- Profil courant (`GET /api/auth/me`) — avec et sans jeton (401 sans jeton).
- Liste des chambres (`GET /api/rooms`) — sans filtre et avec filtres `capacity`/`equipment`.
- Création de réservation (`POST /api/bookings`) — créneau libre (201), puis créneau en conflit sur la même chambre (409).
- Liste des réservations (`GET /api/bookings`) — garde d'authentification vérifiée (401 sans jeton).
- Annulation (`DELETE /api/bookings/:id`) — succès, puis double annulation rejetée (409).

Tous les scénarios ci-dessus ont été exécutés avec succès contre le backend réel (d'abord sur SQLite, puis à l'identique contre l'instance Redis Railway après migration).

## 3. Tests end-to-end automatisés (Selenium)

Suite complète dans [`test/selenium/`](test/selenium/README.md), construite avec le skill `agent-skills/selenium-skill`, pilotant un vrai Chrome (headless) contre le frontend réel (SvelteKit) et le backend réel (Hono + Redis). Page Object Model (`pages/`), attentes explicites uniquement (jamais de `sleep`).

**16 cas de test** répartis sur 3 fichiers :

### `auth.test.ts` (6 cas)
- Inscription réussie connecte l'utilisateur et affiche son nom dans la nav
- Inscription avec un e-mail déjà utilisé affiche une erreur
- Connexion avec un mauvais mot de passe est refusée
- Connexion avec un e-mail inconnu est refusée
- Connexion avec des identifiants valides réussit
- Déconnexion révoque l'accès aux pages protégées

### `rooms.test.ts` (6 cas)
- Affiche les chambres seedées sur la page d'accueil
- Filtre par capacité minimale ne garde que les chambres assez grandes
- Filtre par équipement ne garde que les chambres équipées
- Affiche un message quand aucune chambre ne correspond au filtre
- Cliquer sur « Réserver » ouvre le détail de la chambre
- Visiteur non connecté est invité à se connecter pour réserver

### `booking.test.ts` (4 cas)
- Un nouvel utilisateur n'a aucune réservation
- Réserver un créneau libre redirige vers « Mes réservations »
- Réserver un créneau qui chevauche une réservation existante est refusé
- Annuler une réservation future la fait passer à « annulée »

**Résultat final** : 16 pass / 0 fail, confirmé sur plusieurs exécutions consécutives.

```sh
bun run test:e2e   # depuis la racine du monorepo (backend + frontend doivent tourner)
```

### Bugs applicatifs trouvés et corrigés grâce à cette suite

L'exécution contre un vrai navigateur a révélé 3 bugs réels (invisibles via des tests par `curl`, qui ne simulent pas la frappe utilisateur ni le rendu DOM) :

1. **Champs de formulaire qui s'effacent pendant la frappe** (inscription, connexion) : `value={form?.username ?? ''}` est une liaison Svelte réactive à sens unique qui se réaffirmait pendant que l'utilisateur tapait, effaçant la saisie. *Corrigé* avec `let username = $state(...)` + `bind:value`.
2. **Même défaut sur le formulaire de filtre des chambres**, avec un effet de bord plus grave : un champ vide soumis par le formulaire (`equipment=`) violait une règle de validation stricte côté API (`min(1)`), provoquant une page d'erreur 500 non gérée. *Corrigé* en normalisant les chaînes vides en `undefined` avant l'appel API.
3. **Collision de sélecteur** : une fois connecté, le bouton « Déconnexion » de la barre de navigation est un `<button type="submit">` placé avant le contenu de chaque page dans le DOM — un sélecteur générique cliquait dessus au lieu du vrai bouton de la page, déconnectant l'utilisateur par accident. *Corrigé* en excluant explicitement le formulaire `/logout` des sélecteurs de boutons de page.

### Notes opérationnelles (environnement, pas des bugs applicatifs)

- La connexion Redis d'un process backend de longue durée vers l'instance Railway (via le proxy public) peut se figer après une période d'inactivité ; un redémarrage du backend la rétablit. À surveiller si le backend est un jour déployé en continu derrière ce même accès public.
- Des instances Chrome headless orphelines (sessions WebDriver interrompues par un crash ou un arrêt brutal) peuvent s'accumuler et saturer la mémoire de la machine ; un nettoyage (`pkill -f "headless=new"`) a été nécessaire une fois durant le développement.

## 4. Infrastructure

- `docker-compose.yml` et `apps/backend/Dockerfile` validés avec `docker compose config` (résolution correcte du contexte de build et des variables d'environnement).
- Build et exécution réelle **non vérifiés** : Docker Desktop n'était pas lancé sur la machine de développement au moment des tests.

## 5. Couverture vs. exigences du projet

Le cahier des charges (`context.md`) demande au moins **4 types de tests** (parmi unitaire, intégration, performance, sécurité) avec **≥ 10 cas par type**. État actuel :

| Type de test | Statut | Détail |
|---|---|---|
| Fonctionnel / E2E | ✅ Fait | 16 cas Selenium (ci-dessus) |
| Intégration (API) | ✅ Fait (manuel) | Scénarios curl ci-dessus — à automatiser/formaliser si requis pour la livraison |
| Unitaire | ❌ À faire | Aucun test isolé (ex. `bun test` sur les repositories Redis, la logique de détection de conflit, les helpers) |
| Performance | ❌ À faire | Aucune mesure de charge/latence |
| Sécurité | ❌ À faire | Aucun test ciblé (ex. injection, contournement d'auth, rate limiting) |

**Prochaine étape suggérée** : ajouter des tests unitaires `bun test` sur le backend (repositories + logique métier) et une passe de tests de sécurité de base, pour couvrir les 4 types exigés par le cahier des charges.
