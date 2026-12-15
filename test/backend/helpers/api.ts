import app from "../../../apps/backend/src/index";

type Options = { method?: string; token?: string; body?: unknown };

/** Appelle l'API Hono en mémoire (sans port réseau). */
export async function api(path: string, { method = "GET", token, body }: Options = {}) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await app.fetch(
    new Request(`http://localhost${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  );
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

let counter = 0;
/** Crée un compte unique et renvoie ses identifiants + son jeton. */
export async function registerUser(prefix = "user") {
  counter += 1;
  const username = `${prefix}${counter}`;
  const email = `${username}@example.com`;
  const password = "motdepasse123";
  const res = await api("/api/auth/register", { method: "POST", body: { username, email, password } });
  return { username, email, password, token: res.body.token as string, id: res.body.user.id as number };
}
