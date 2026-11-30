import { randomBytes, scrypt as scryptCallback, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

function scryptAsync(
  password: string,
  salt: string,
  keylen: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keylen, options, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

/**
 * Hashing seguro com scrypt nativo do Node.js (zero dependências nativas externas,
 * garantindo compatibilidade total em ambientes serverless como Vercel).
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = await scryptAsync(plainPassword, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });

  return `$scrypt$n=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}$${salt}$${derived.toString('hex')}`;
}

async function verifyScryptHash(hash: string, plainPassword: string): Promise<boolean> {
  const parts = hash.split('$');
  // Formato: ['', 'scrypt', 'n=...,r=...,p=...', '<saltHex>', '<keyHex>']
  if (parts.length !== 5 || parts[1] !== 'scrypt') {
    return false;
  }

  const paramsPart = parts[2] ?? '';
  const salt = parts[3] ?? '';
  const storedHex = parts[4] ?? '';
  if (!salt || !storedHex) {
    return false;
  }

  const params = Object.fromEntries(
    paramsPart.split(',').map((pair) => {
      const [k, v] = pair.split('=');
      return [k, Number(v)];
    }),
  );

  const N = Number.isFinite(params.n) ? params.n : SCRYPT_N;
  const r = Number.isFinite(params.r) ? params.r : SCRYPT_R;
  const p = Number.isFinite(params.p) ? params.p : SCRYPT_P;

  const storedBuffer = Buffer.from(storedHex, 'hex');
  const derived = await scryptAsync(plainPassword, salt, storedBuffer.length, { N, r, p });

  if (derived.length !== storedBuffer.length) {
    return false;
  }

  return timingSafeEqual(derived, storedBuffer);
}

export async function verifyPassword(hash: string, plainPassword: string): Promise<boolean> {
  if (hash.startsWith('$scrypt$')) {
    return verifyScryptHash(hash, plainPassword);
  }

  if (hash.startsWith('$argon2')) {
    try {
      const argon2 = await import('argon2');
      return await argon2.default.verify(hash, plainPassword);
    } catch {
      return false;
    }
  }

  return false;
}
