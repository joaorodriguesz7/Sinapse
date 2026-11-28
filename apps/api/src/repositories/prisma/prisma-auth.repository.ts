import type { PrismaClient } from '@prisma/client';
import type { AuthRepository, StoredUserRecord } from '../contracts.js';

function mapUser(raw: {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  avatarUrl: string | null;
  onboardingCompletedAt: Date | null;
  createdAt: Date;
  preferences: {
    objective: StoredUserRecord['preferences']['objective'];
    theme: StoredUserRecord['preferences']['theme'];
    glassQuality: StoredUserRecord['preferences']['glassQuality'];
    reducedMotion: boolean;
    timezone: string;
    dailyHoursTarget: number;
    weeklyHoursTarget: number;
    availableWeekdays: number[];
    preferredPeriod: string;
    timerMode: string;
    pomodoroFocusMinutes: number;
    pomodoroBreakMinutes: number;
    reviewIntervalsDays: number[];
  } | null;
}): StoredUserRecord {
  const prefs = raw.preferences;
  return {
    id: raw.id,
    email: raw.email,
    name: raw.name,
    passwordHash: raw.passwordHash,
    avatarUrl: raw.avatarUrl,
    onboardingCompletedAt: raw.onboardingCompletedAt,
    createdAt: raw.createdAt,
    preferences: {
      objective: prefs?.objective ?? 'PUBLIC_EXAM',
      theme: prefs?.theme ?? 'DARK',
      glassQuality: prefs?.glassQuality ?? 'HIGH',
      reducedMotion: prefs?.reducedMotion ?? false,
      timezone: prefs?.timezone ?? 'America/Sao_Paulo',
      dailyHoursTarget: prefs?.dailyHoursTarget ?? 3,
      weeklyHoursTarget: prefs?.weeklyHoursTarget ?? 18,
      availableWeekdays: prefs?.availableWeekdays ?? [1, 2, 3, 4, 5, 6],
      preferredPeriod: (prefs?.preferredPeriod as StoredUserRecord['preferences']['preferredPeriod']) ?? 'MORNING',
      timerMode: prefs?.timerMode === 'STOPWATCH' ? 'STOPWATCH' : 'POMODORO',
      pomodoroFocusMinutes: prefs?.pomodoroFocusMinutes ?? 50,
      pomodoroBreakMinutes: prefs?.pomodoroBreakMinutes ?? 10,
      reviewIntervalsDays: prefs?.reviewIntervalsDays ?? [1, 7, 15, 30, 60],
    },
  };
}

export function createPrismaAuthRepository(prisma: PrismaClient): AuthRepository {
  return {
    async findUserByEmail(email) {
      const user = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
        include: { preferences: true },
      });
      return user ? mapUser(user) : null;
    },

    async findUserById(id) {
      const user = await prisma.user.findUnique({
        where: { id },
        include: { preferences: true },
      });
      return user ? mapUser(user) : null;
    },

    async createUser(input) {
      const user = await prisma.user.create({
        data: {
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          passwordHash: input.passwordHash,
          preferences: {
            create: {},
          },
        },
        include: { preferences: true },
      });
      return mapUser(user);
    },

    async createRefreshToken(input) {
      return prisma.refreshToken.create({
        data: {
          userId: input.userId,
          tokenHash: input.tokenHash,
          familyId: input.familyId,
          userAgent: input.userAgent,
          ipAddress: input.ipAddress,
          expiresAt: input.expiresAt,
        },
      });
    },

    async findRefreshTokenByHash(tokenHash) {
      return prisma.refreshToken.findUnique({
        where: { tokenHash },
      });
    },

    async rotateRefreshToken(input) {
      await prisma.$transaction([
        prisma.refreshToken.update({
          where: { id: input.oldTokenId },
          data: {
            revokedAt: new Date(),
            replacedBy: input.newTokenHash,
          },
        }),
        prisma.refreshToken.create({
          data: {
            userId: input.userId,
            tokenHash: input.newTokenHash,
            familyId: input.familyId,
            userAgent: input.userAgent,
            ipAddress: input.ipAddress,
            expiresAt: input.expiresAt,
          },
        }),
      ]);
    },

    async revokeRefreshTokenByHash(tokenHash) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },

    async revokeTokenFamily(familyId) {
      await prisma.refreshToken.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
  };
}
