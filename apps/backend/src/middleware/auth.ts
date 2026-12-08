import type { Context, Next } from "hono";
import { verify } from "hono/jwt";
import type { JwtPayload } from "../types";
import { JWT_SECRET } from "../config";

export async function authMiddleware(c: Context, next: Next) {
  const header = c.req.header("Authorization");
  if (!header?.startsWith("Bearer ")) {
    return c.json({ error: "Authentification requise" }, 401);
  }

  const token = header.slice("Bearer ".length);

  try {
    const payload = (await verify(token, JWT_SECRET, "HS256")) as JwtPayload;
    c.set("userId", payload.sub);
    c.set("username", payload.username);
  } catch {
    return c.json({ error: "Jeton invalide ou expiré" }, 401);
  }

  await next();
}
