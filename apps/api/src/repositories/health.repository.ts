import { env } from '../config/env.js';
import { getPrismaClient } from '../lib/prisma.js';

export type DatabaseStatus = 'connected' | 'unconfigured' | 'unavailable';

export async function checkDatabaseConnectivity(): Promise<DatabaseStatus> {
  if (!env.DATABASE_URL) {
    return 'unconfigured';
  }

  const prisma = getPrismaClient();
  if (!prisma) {
    return 'unconfigured';
  }

  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Database ping timeout')), 1200),
      ),
    ]);
    return 'connected';
  } catch {
    return 'unavailable';
  }
}
