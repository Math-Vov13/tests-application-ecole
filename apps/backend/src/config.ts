export const JWT_SECRET = process.env.JWT_SECRET ?? "change-me-in-production";
export const JWT_EXPIRES_IN_SECONDS = 60 * 60 * 24; // 24h
export const PORT = Number(process.env.PORT ?? 3000);
