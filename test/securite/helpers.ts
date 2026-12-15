import { sign } from "hono/jwt";
import { JWT_SECRET } from "../../apps/backend/src/config";
import app from "../../apps/backend/src/index";

export { api, registerUser } from "../backend/helpers/api";
export { fakeRedis } from "../backend/helpers/fakeRedis";
export { futureSlot } from "../backend/helpers/data";
export { initDb } from "../../apps/backend/src/db";
export { app };

export const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;

export const b64url = (value: unknown) =>
  Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");

/** Jeton valide pour l'utilisateur `sub`, signé avec le vrai secret. */
export const signFor = (sub: number, username = "u") =>
  sign({ sub, username, exp: inOneHour() }, JWT_SECRET, "HS256");

/** Requête brute sur l'application (pour contrôler en-têtes et corps exacts). */
export const raw = (path: string, init?: RequestInit) => app.fetch(new Request(`http://localhost${path}`, init));
