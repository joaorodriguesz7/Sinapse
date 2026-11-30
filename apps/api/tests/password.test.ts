import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/lib/password.js';

describe('Password hashing (scrypt serverless-safe)', () => {
  it('gera hash scrypt e valida senha correta e incorreta', async () => {
    const hash = await hashPassword('SenhaForte123!');
    expect(hash.startsWith('$scrypt$')).toBe(true);

    expect(await verifyPassword(hash, 'SenhaForte123!')).toBe(true);
    expect(await verifyPassword(hash, 'SenhaErrada123!')).toBe(false);
  });

  it('retorna false para hashes malformados ou desconhecidos', async () => {
    expect(await verifyPassword('', 'abc')).toBe(false);
    expect(await verifyPassword('$scrypt$invalid', 'abc')).toBe(false);
    expect(await verifyPassword('$unknown$hash', 'abc')).toBe(false);
  });
});
