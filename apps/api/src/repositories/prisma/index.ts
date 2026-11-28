import type { PrismaClient } from '@prisma/client';
import type { AppRepositories } from '../contracts.js';
import { createPrismaAuthRepository } from './prisma-auth.repository.js';
import { createPrismaDashboardRepository } from './prisma-dashboard.repository.js';
import { createPrismaGoalRepository } from './prisma-goal.repository.js';
import { createPrismaOnboardingRepository } from './prisma-onboarding.repository.js';
import { createPrismaStudySessionRepository } from './prisma-study-session.repository.js';
import { createPrismaSubjectRepository } from './prisma-subject.repository.js';

export function createPrismaRepositories(prisma: PrismaClient): AppRepositories {
  return {
    auth: createPrismaAuthRepository(prisma),
    subjects: createPrismaSubjectRepository(prisma),
    sessions: createPrismaStudySessionRepository(prisma),
    goals: createPrismaGoalRepository(prisma),
    onboarding: createPrismaOnboardingRepository(prisma),
    dashboard: createPrismaDashboardRepository(prisma),
  };
}
