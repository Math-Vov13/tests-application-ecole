import { Hono } from "hono";
import { logger } from "hono/logger";
import { cors } from "hono/cors";
import { initDb } from "./db";
import { authRoutes } from "./routes/auth";
import { roomRoutes } from "./routes/rooms";
import { bookingRoutes } from "./routes/bookings";
import { PORT } from "./config";

await initDb();

const app = new Hono();

app.use("*", logger());
app.use("*", cors());

app.get("/", (c) => c.json({ name: "EasyBooking API", status: "ok" }));
app.get("/health", (c) => c.json({ status: "ok" }));

app.route("/api/auth", authRoutes);
app.route("/api/rooms", roomRoutes);
app.route("/api/bookings", bookingRoutes);

app.notFound((c) => c.json({ error: "Route introuvable" }, 404));

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Erreur interne du serveur" }, 500);
});

export default {
  port: PORT,
  fetch: app.fetch,
};
