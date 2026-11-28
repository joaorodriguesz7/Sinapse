import type { PrismaClient } from '@prisma/client';
import type { AppRepositories } from '../contracts.js';
import { createPrismaAuthRepository } from './prisma-auth.repository.js';
import { createPrismaCalendarRepository } from './prisma-calendar.repository.js';
import { createPrismaStudyCycleRepository } from './prisma-cycle.repository.js';
import { createPrismaDashboardRepository } from './prisma-dashboard.repository.js';
import { createPrismaGoalRepository } from './prisma-goal.repository.js';
import { createPrismaMistakeRepository } from './prisma-mistake.repository.js';
import { createPrismaOnboardingRepository } from './prisma-onboarding.repository.js';
import { createPrismaQuestionRepository } from './prisma-question.repository.js';
import { createPrismaReviewRepository } from './prisma-review.repository.js';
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
    calendar: createPrismaCalendarRepository(prisma),
    cycles: createPrismaStudyCycleRepository(prisma),
    reviews: createPrismaReviewRepository(prisma),
    questions: createPrismaQuestionRepository(prisma),
    mistakes: createPrismaMistakeRepository(prisma),
  };
}
