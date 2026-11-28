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

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Database ping timeout')), 6000);
      }),
    ]);
    return 'connected';
  } catch {
    return 'unavailable';
  } finally {
    if (timer) clearTimeout(timer);
  }
}
