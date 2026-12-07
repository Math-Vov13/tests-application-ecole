import { Database } from "bun:sqlite";

const DATABASE_PATH = process.env.DATABASE_PATH ?? "./data.sqlite";

export const db = new Database(DATABASE_PATH, { create: true });
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    equipment TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER NOT NULL REFERENCES rooms(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const roomCount = db.query("SELECT COUNT(*) as count FROM rooms").get() as { count: number };

if (roomCount.count === 0) {
  const seedRoom = db.prepare(
    "INSERT INTO rooms (name, capacity, equipment) VALUES (?, ?, ?)"
  );
  const seedRooms: [string, number, string][] = [
    ["Salle Atlas", 4, "ecran,wifi"],
    ["Salle Orion", 8, "projecteur,wifi,visioconference"],
    ["Salle Lagon", 2, "wifi"],
    ["Salle Everest", 12, "projecteur,visioconference,tableau blanc"],
  ];
  for (const room of seedRooms) seedRoom.run(...room);
}
