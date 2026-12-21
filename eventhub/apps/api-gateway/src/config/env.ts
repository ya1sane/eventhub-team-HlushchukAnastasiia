export const env = {
  PORT: Number(process.env.PORT ?? 3000),
  WEB_ORIGIN: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  NODE_ENV: process.env.NODE_ENV ?? "development",
  LOG_LEVEL: process.env.LOG_LEVEL ?? "debug",
};
