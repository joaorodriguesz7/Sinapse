import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  HOST: z.string().default('0.0.0.0'),
  ENABLE_SWAGGER: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true' || v === '1')),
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

export type AppEnv = Omit<z.infer<typeof envSchema>, 'ENABLE_SWAGGER'> & {
  ENABLE_SWAGGER: boolean;
};

const WEAK_SECRET_MARKERS = ['dev-only', 'change-me', 'substitua', 'example', 'secret-minimum'];

function isWeakSecret(secret: string): boolean {
  if (secret.length < 32) return true;
  const lower = secret.toLowerCase();
  return WEAK_SECRET_MARKERS.some((marker) => lower.includes(marker));
}

/**
 * Impede boot em produção com segredos fracos/padrão, CORS aberto ou banco sem credencial própria.
 */
export function validateRuntimeEnv(config: AppEnv): void {
  if (config.NODE_ENV !== 'production') {
    return;
  }

  if (!config.DATABASE_URL || config.DATABASE_URL.includes('sinapse:sinapse@localhost')) {
    throw new Error(
      'Segurança: DATABASE_URL ausente ou usando credenciais padrão de desenvolvimento em produção.',
    );
  }

  const secrets = [
    { name: 'JWT_ACCESS_SECRET', value: config.JWT_ACCESS_SECRET },
    { name: 'JWT_REFRESH_SECRET', value: config.JWT_REFRESH_SECRET },
    { name: 'COOKIE_SECRET', value: config.COOKIE_SECRET },
  ];

  for (const item of secrets) {
    if (isWeakSecret(item.value)) {
      throw new Error(
        `Segurança: ${item.name} deve ter ao menos 32 caracteres aleatórios e não usar valores de exemplo em produção.`,
      );
    }
  }

  const uniqueSecrets = new Set(secrets.map((s) => s.value));
  if (uniqueSecrets.size !== secrets.length) {
    throw new Error(
      'Segurança: JWT_ACCESS_SECRET, JWT_REFRESH_SECRET e COOKIE_SECRET devem ser distintos entre si.',
    );
  }

  if (config.CORS_ORIGIN.split(',').some((o) => o.trim() === '*')) {
    throw new Error('Segurança: CORS_ORIGIN não pode usar wildcard "*" em produção.');
  }
}

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Configuração de ambiente inválida:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env: AppEnv = {
  ...parsed.data,
  ENABLE_SWAGGER: parsed.data.ENABLE_SWAGGER ?? parsed.data.NODE_ENV !== 'production',
};

const isVercelWithoutDatabase = process.env.VERCEL === '1' && !env.DATABASE_URL;

if (!isVercelWithoutDatabase) {
  try {
    validateRuntimeEnv(env);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

export function getAllowedOrigins(): string[] {
  const configured = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.VERCEL === '1') {
    for (const host of [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ]) {
      if (host) {
        const origin = host.startsWith('http') ? host : `https://${host}`;
        if (!configured.includes(origin)) {
          configured.push(origin);
        }
      }
    }
  }

  return configured;
}
