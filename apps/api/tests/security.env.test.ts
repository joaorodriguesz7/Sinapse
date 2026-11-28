import { describe, expect, it } from 'vitest';
import { validateRuntimeEnv, type AppEnv } from '../src/config/env.js';

function makeProdEnv(overrides: Partial<AppEnv> = {}): AppEnv {
  return {
    NODE_ENV: 'production',
    PORT: 3333,
    HOST: '0.0.0.0',
    ENABLE_SWAGGER: false,
    DATABASE_URL: 'postgresql://prod_user:strong_db_pass_9918@db.example.com:5432/sinapse',
    JWT_ACCESS_SECRET: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6_access',
    JWT_REFRESH_SECRET: 'z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4_refresh',
    COOKIE_SECRET: 'q1w2e3r4t5y6u7i8o9p0a1s2d3f4g5h6_cookie',
    CORS_ORIGIN: 'https://sinapse-indol.vercel.app',
    DEFAULT_TIMEZONE: 'America/Sao_Paulo',
    ...overrides,
  };
}

describe('validateRuntimeEnv (Segurança em produção)', () => {
  it('aceita configuração forte e distinta em produção', () => {
    expect(() => validateRuntimeEnv(makeProdEnv())).not.toThrow();
  });

  it('rejeita DATABASE_URL vazio ou padrão de dev em produção', () => {
    expect(() => validateRuntimeEnv(makeProdEnv({ DATABASE_URL: '' }))).toThrow();
    expect(() =>
      validateRuntimeEnv(
        makeProdEnv({
          DATABASE_URL: 'postgresql://sinapse:sinapse@localhost:5432/sinapse',
        }),
      ),
    ).toThrow();
  });

  it('rejeita segredos de exemplo, curtos ou repetidos em produção', () => {
    expect(() =>
      validateRuntimeEnv(
        makeProdEnv({
          JWT_ACCESS_SECRET: 'dev-only-change-me-access-secret-minimum-32-chars',
        }),
      ),
    ).toThrow();

    expect(() =>
      validateRuntimeEnv(
        makeProdEnv({
          JWT_ACCESS_SECRET: 'short-secret',
        }),
      ),
    ).toThrow();

    const repeated = 'x1y2z3a4b5c6d7e8f9g0h1i2j3k4l5m6n7o8';
    expect(() =>
      validateRuntimeEnv(
        makeProdEnv({
          JWT_ACCESS_SECRET: repeated,
          JWT_REFRESH_SECRET: repeated,
        }),
      ),
    ).toThrow();
  });

  it('rejeita CORS wildcard "*" em produção', () => {
    expect(() =>
      validateRuntimeEnv(makeProdEnv({ CORS_ORIGIN: '*' })),
    ).toThrow();
  });
});
