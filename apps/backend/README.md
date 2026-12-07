# EasyBooking — Backend

API REST pour l'application de réservation de salles, construite avec [Hono](https://hono.dev) sur [Bun](https://bun.sh).

## Installer les dépendances

Depuis la racine du monorepo :

```sh
bun install
```

## Configuration

Copier `.env.example` vers `.env` et renseigner `REDIS_URL` :

```sh
cp .env.example .env
```

`REDIS_URL` doit pointer vers l'instance Redis (déployée sur [Railway](https://railway.app)) :
- en local, utiliser l'URL **publique** du proxy Railway (`REDIS_PUBLIC_URL` dans les variables du service) — le hostname interne `*.railway.internal` n'est joignable que depuis un service déployé dans le même projet Railway.
- une fois le backend lui-même déployé sur Railway, utiliser l'URL interne (`REDIS_URL`/`REDISHOST`) pour éviter la sortie réseau publique.

Récupérer les variables du service : `railway variable list --service <redis-service-id> --json`.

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
| GET     | `/api/auth/me`        | oui  | Profil de l'utilisateur connecté              |
| GET     | `/api/rooms`          | non  | Liste des salles (filtres `capacity`, `equipment`) |
| GET     | `/api/rooms/:id`      | non  | Détail d'une salle                            |
| POST    | `/api/bookings`       | oui  | Réserver une salle pour un créneau            |
| GET     | `/api/bookings`       | oui  | Lister ses propres réservations               |
| DELETE  | `/api/bookings/:id`   | oui  | Annuler une réservation future                |

Les routes protégées attendent un header `Authorization: Bearer <token>`.

## Données

Stockage via [Redis](https://redis.io) (client natif `Bun.redis`, pas de dépendance externe), hébergé sur Railway. Pas de schéma relationnel : chaque entité est un hash (`user:{id}`, `room:{id}`, `booking:{id}`), avec des index secondaires en sets/clés simples (`user:email:{email}`, `rooms:ids`, `room:{id}:bookings`, `user:{id}:bookings`) et des compteurs incrémentaux (`counter:user:id`, `counter:booking:id`) pour les identifiants. Le détail est dans `src/repositories/*.ts`. Quelques salles sont pré-remplies au démarrage si `rooms:ids` est vide (`src/db.ts`).
