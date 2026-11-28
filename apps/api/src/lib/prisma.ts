import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

const globalForPrisma = globalThis as typeof globalThis & {
  sinapsePrisma?: PrismaClient;
};

export function getPrismaClient(): PrismaClient | null {
  if (!env.DATABASE_URL) {
    return null;
  }

  if (!globalForPrisma.sinapsePrisma) {
    globalForPrisma.sinapsePrisma = new PrismaClient({
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  return globalForPrisma.sinapsePrisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (globalForPrisma.sinapsePrisma) {
    await globalForPrisma.sinapsePrisma.$disconnect();
    globalForPrisma.sinapsePrisma = undefined;
  }
}
