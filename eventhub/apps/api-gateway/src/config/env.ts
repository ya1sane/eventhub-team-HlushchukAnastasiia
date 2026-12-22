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
});

export const env = envSchema.parse(process.env);
