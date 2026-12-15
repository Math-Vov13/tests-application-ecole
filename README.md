# EasyBooking

EasyBooking est un MVP de réservation de salles. L'interface et les messages sont en français. Les comptes utilisent JWT, les données sont stockées dans Redis (Railway) et les créneaux sont définis par une date/heure de début et de fin.

Monorepo full JS/TypeScript géré avec [Bun](https://bun.sh) (workspaces) :

- `apps/backend` — API REST avec [Hono](https://hono.dev) (terminé)
- `apps/frontend` — interface avec [SvelteKit](https://kit.svelte.dev) + [Tailwind CSS](https://tailwindcss.com)
- `test/` — tests automatisés (unitaire, intégration, sécurité, performance, bout en bout)

## Fonctionnalités

- Inscription et connexion par adresse e-mail, avec validation du mot de passe.
- Catalogue de salles, filtre par capacité et équipement.
- Recherche de disponibilité pour un créneau précis et contrôle des conflits lors de la réservation.
- Historique personnel, annulation d'une réservation future et libération du créneau.

## Prérequis

- [Bun](https://bun.sh) ≥ 1.3

## Démarrage local

```sh
curl -fsSL https://bun.sh/install | bash # Installer bun sur windows avec: powershell -c "irm bun.sh/install.ps1|iex"
bun install # Installation des dépendances
cp apps/backend/.env.example apps/backend/.env   # renseigner REDIS_URL (instance Railway)
bun run dev   # backend (http://localhost:3000) + frontend (http://localhost:5173)
```

Voir [apps/backend/README.md](apps/backend/README.md) pour le détail des routes de l'API et [apps/frontend/README.md](apps/frontend/README.md) pour les conventions frontend.

## Architecture

Monorepo organisé en workspaces Bun (`apps/*` et `test/*`), chaque app ayant son propre `package.json`. Le backend utilise Redis (client natif `Bun.redis`, hébergé sur Railway) pour le stockage et `hono/jwt` pour l'authentification. Côté frontend, tous les appels à l'API sont centralisés dans les fichiers `+page.server.ts`/`+layout.server.ts` (jamais depuis un composant), et le thème (couleurs) est piloté par des variables CSS dans `apps/frontend/src/lib/assets/layout.css`.

## Tests

Quatre types de tests sont exigés par le cahier des charges, avec au moins 10 cas chacun : unitaire, intégration, performance et sécurité. Un cinquième, de bout en bout, s'y ajoute en complément. Chaque suite se lance depuis la racine avec la commande du tableau ci-dessous.

| Type | Dossier | Commande | Ce qui tourne |
|---|---|---|---|
| Unitaire et intégration | [test/backend/](test/backend/) | `bun run test:backend` | Le code de l'API en mémoire, avec un faux Redis. Environ 2 s, aucune donnée réelle touchée. |
| Sécurité | [test/securite/](test/securite/) | `bun run test:securite` | Jetons falsifiés, accès aux données d'autrui, injections, en-têtes, abus. Même faux Redis. |
| Performance | [test/performance/](test/performance/) | `bun run test:performance` | Le vrai backend (`BASE_URL`, `http://localhost:3000` par défaut) et une vraie base Redis. |
| Bout en bout | [test/selenium/](test/selenium/) | `bun run test:e2e` | Le site dans Chrome via Selenium, voir [test/selenium/README.md](test/selenium/README.md). |

Les tests de performance et de bout en bout demandent que l'application tourne (`bun run dev` dans un autre terminal). Utilise pour cela une base Redis réservée aux tests : ces suites y créent des comptes et des réservations.

### Résultats de la dernière campagne (15 décembre 2026)

| Type | Tests | Réussis | Échoués |
|---|---|---|---|
| Unitaire | 33 | 33 | 0 |
| Intégration | 37 | 37 | 0 |
| Performance | 10 | 9 | 1 |
| Sécurité | 25 | 20 | 5 |
| Bout en bout | 16 | 16 | 0 |

Les six échecs sont de vrais défauts de l'application, laissés volontairement non corrigés pour que la campagne reste un état des lieux fidèle : double réservation possible quand deux demandes arrivent en même temps (TC-028), pas de limite sur les tentatives de connexion (TC-038), pas de longueur maximale du mot de passe (TC-037), JSON mal formé en erreur 500 (TC-036), CORS ouvert à toutes les origines (TC-039) et en-tête `nosniff` absent (TC-040).
