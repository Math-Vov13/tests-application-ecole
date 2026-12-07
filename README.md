# EasyBooking

EasyBooking est un MVP de réservation de salles. L'interface et les messages sont en français. Les comptes utilisent JWT, les données sont stockées dans Redis (Railway) et les créneaux sont définis par une date/heure de début et de fin.

Monorepo full JS/TypeScript géré avec [Bun](https://bun.sh) (workspaces) :

- `apps/backend` — API REST avec [Hono](https://hono.dev) (terminé)
- `apps/frontend` — interface avec [SvelteKit](https://kit.svelte.dev) + [Tailwind CSS](https://tailwindcss.com)

## Fonctionnalités

- Inscription et connexion par adresse e-mail, avec validation du mot de passe.
- Catalogue de salles, filtre par capacité et équipement.
- Recherche de disponibilité pour un créneau précis et contrôle des conflits lors de la réservation.
- Historique personnel, annulation d'une réservation future et libération du créneau.

## Prérequis

- [Bun](https://bun.sh) ≥ 1.3

## Démarrage local

```sh
bun install
cp apps/backend/.env.example apps/backend/.env   # renseigner REDIS_URL (instance Railway)
bun run dev   # backend (http://localhost:3000) + frontend (http://localhost:5173)
```

Voir [apps/backend/README.md](apps/backend/README.md) pour le détail des routes de l'API et [apps/frontend/README.md](apps/frontend/README.md) pour les conventions frontend.

## Architecture

Monorepo organisé en workspaces Bun (`apps/*`), chaque app ayant son propre `package.json`. Le backend utilise Redis (client natif `Bun.redis`, hébergé sur Railway) pour le stockage et `hono/jwt` pour l'authentification. Côté frontend, tous les appels à l'API sont centralisés dans les fichiers `+page.server.ts`/`+layout.server.ts` (jamais depuis un composant), et le thème (couleurs) est piloté par des variables CSS dans `apps/frontend/src/lib/assets/layout.css`.

## Test

À définir : plan de test complet (unitaire, intégration, performance, sécurité).
