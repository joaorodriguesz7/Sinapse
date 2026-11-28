import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().optional().default(''),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev-only-change-me-access-secret-minimum-32-chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-only-change-me-refresh-secret-minimum-32-chars'),
  COOKIE_SECRET: z
    .string()
    .min(16)
    .default('dev-only-change-me-cookie-secret-minimum-32-chars'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DEFAULT_TIMEZONE: z.string().default('America/Sao_Paulo'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Configuração de ambiente inválida:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export function getAllowedOrigins(): string[] {
  return env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}
