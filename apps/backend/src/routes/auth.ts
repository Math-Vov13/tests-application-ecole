import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { sign } from "hono/jwt";
import { createUser, findUserByEmail, findUserByUsername, getUserById } from "../repositories/users";
import type { UserRecord } from "../repositories/users";
import { JWT_SECRET, JWT_EXPIRES_IN_SECONDS } from "../config";
import { authMiddleware } from "../middleware/auth";
import { zodErrorHook } from "../lib/validation";

const registerSchema = z.object({
  username: z.string().trim().min(3, "3 caractères minimum"),
  email: z.string().trim().email("Adresse e-mail invalide"),
  password: z.string().min(8, "8 caractères minimum"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

async function issueToken(user: Pick<UserRecord, "id" | "username">) {
  const exp = Math.floor(Date.now() / 1000) + JWT_EXPIRES_IN_SECONDS;
  return sign({ sub: user.id, username: user.username, exp }, JWT_SECRET, "HS256");
}

type Variables = {
  userId: number;
  username: string;
};

export const authRoutes = new Hono<{ Variables: Variables }>();

authRoutes.post("/register", zValidator("json", registerSchema, zodErrorHook), async (c) => {
  const { username, email, password } = c.req.valid("json");

  const [existingEmail, existingUsername] = await Promise.all([
    findUserByEmail(email),
    findUserByUsername(username),
  ]);

  if (existingEmail || existingUsername) {
    return c.json({ error: "Cet e-mail ou ce nom d'utilisateur est déjà utilisé" }, 409);
  }

  const passwordHash = await Bun.password.hash(password);
  const user = await createUser({ username, email, passwordHash });
  const token = await issueToken(user);

  return c.json(
    { message: "Compte créé avec succès", token, user: { id: user.id, username, email } },
    201
  );
});

authRoutes.post("/login", zValidator("json", loginSchema, zodErrorHook), async (c) => {
  const { email, password } = c.req.valid("json");

  const user = await findUserByEmail(email);

  if (!user || !(await Bun.password.verify(password, user.passwordHash))) {
    return c.json({ error: "E-mail ou mot de passe incorrect" }, 401);
  }

  const token = await issueToken(user);

  return c.json({
    message: "Connexion réussie",
    token,
    user: { id: user.id, username: user.username, email: user.email },
  });
});

authRoutes.get("/me", authMiddleware, async (c) => {
  const userId = c.get("userId");
  const user = await getUserById(userId);

  if (!user) return c.json({ error: "Utilisateur introuvable" }, 404);

  return c.json({ user: { id: user.id, username: user.username, email: user.email } });
});
