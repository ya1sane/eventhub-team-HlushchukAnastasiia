import { config as loadDotenv } from "dotenv";
import { z } from "zod";

loadDotenv();

const envSchema = z.object({
  // без значення за замовчуванням: краще не стартувати, ніж підключитися «кудись»
  DATABASE_URL: z.string().url(),
  PRISMA_LOG: z.enum(["query", "off"]).default("off"),
  PORT: z.coerce.number().int().default(3000),
  WEB_ORIGIN: z.string().default("http://localhost:5173"),
  NODE_ENV: z.string().default("development"),
  LOG_LEVEL: z.string().default("debug"),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  ORDER_HOLD_MINUTES: z.coerce.number().int().positive().default(15),
  // z.coerce.boolean() вважав би рядок "false" істиною
  SWEEPER_ENABLED: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
  SWEEPER_BATCH: z.coerce.number().int().positive().default(200),
  // порожні значення означають, що вхід через Google не налаштовано
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  GOOGLE_REDIRECT_URI: z.string().url().default("http://localhost:5173/api/auth/google/callback"),
});

export const env = envSchema.parse(process.env);
