# EasyBooking — Frontend

Interface utilisateur construite avec [SvelteKit](https://kit.svelte.dev) et [Tailwind CSS](https://tailwindcss.com).

## Démarrer

Depuis la racine du monorepo :

```sh
bun install
cp apps/frontend/.env.example apps/frontend/.env   # ajuster API_URL si besoin
bun run dev:frontend
```

L'interface écoute sur http://localhost:5173 et consomme l'API backend (`apps/backend`, http://localhost:3000 par défaut).

## Conventions

- **Tous les appels à l'API Hono se font côté serveur**, dans les fichiers `+page.server.ts` / `+layout.server.ts` (fonctions `load` et `actions`). Aucun composant `.svelte` n'appelle directement l'API : les pages ne font que lire les données déjà chargées (`data`) ou soumettre des formulaires (`<form method="POST">`), SvelteKit gérant la navigation/rafraîchissement.
  - `src/lib/server/api.ts` — client HTTP minimal (`apiFetch`) vers le backend, utilisable uniquement côté serveur.
  - `src/lib/server/session.ts` — pose/efface le cookie `session` (JWT émis par le backend).
  - `src/hooks.server.ts` — lit le cookie dans `event.locals.token` pour chaque requête.
  - `src/routes/+layout.server.ts` — restaure la session (appel à `/api/auth/me`) et expose `user` à toutes les pages.
- **Thème** : les couleurs sont définies comme variables CSS dans `src/lib/assets/layout.css` (`:root { --app-* }`), puis exposées à Tailwind via `@theme inline` (classes `bg-app-*`, `text-app-*`, `border-app-*`). Changer l'apparence de l'app ne nécessite de toucher qu'à ce fichier.

## Vérifier les types

```sh
bun run check
```
