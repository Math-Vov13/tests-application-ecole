# EasyBooking — Backend

API REST pour l'application de réservation de salles, construite avec [Hono](https://hono.dev) sur [Bun](https://bun.sh).

## Installer les dépendances

Depuis la racine du monorepo :

```sh
bun install
```

## Configuration

Copier `.env.example` vers `.env` et ajuster si besoin :

```sh
cp .env.example .env
```

## Lancer en développement

```sh
bun run dev
# ou depuis la racine : bun run dev:backend
```

L'API écoute sur http://localhost:3000.

## Routes

| Méthode | Route                | Auth | Description                                  |
| ------- | --------------------- | ---- | --------------------------------------------- |
| POST    | `/api/auth/register`  | non  | Créer un compte                               |
| POST    | `/api/auth/login`     | non  | Se connecter, retourne un token JWT           |
| GET     | `/api/rooms`          | non  | Liste des salles (filtres `capacity`, `equipment`) |
| GET     | `/api/rooms/:id`      | non  | Détail d'une salle                            |
| POST    | `/api/bookings`       | oui  | Réserver une salle pour un créneau            |
| GET     | `/api/bookings`       | oui  | Lister ses propres réservations               |
| DELETE  | `/api/bookings/:id`   | oui  | Annuler une réservation future                |

Les routes protégées attendent un header `Authorization: Bearer <token>`.

## Données

Stockage via `bun:sqlite` dans le fichier défini par `DATABASE_PATH` (par défaut `./data.sqlite`, ignoré par git). Les tables sont créées automatiquement au démarrage et quelques salles sont pré-remplies si la table est vide.
