import type { PrismaClient } from '@prisma/client';
import type { OnboardingRepository } from '../contracts.js';

export function createPrismaOnboardingRepository(prisma: PrismaClient): OnboardingRepository {
  return {
    async saveCompletedOnboarding(userId, payload) {
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: {
            name: payload.studentName.trim(),
            onboardingCompletedAt: new Date(),
          },
        });

        await tx.userPreferences.upsert({
          where: { userId },
          create: {
            userId,
            objective: payload.objective,
            theme: payload.routine.theme,
            glassQuality: payload.routine.glassQuality,
            timezone: payload.routine.timezone,
            dailyHoursTarget: payload.goals.dailyHoursTarget,
            weeklyHoursTarget: payload.goals.weeklyHoursTarget,
            availableWeekdays: payload.goals.availableWeekdays,
            preferredPeriod: payload.routine.preferredPeriod,
            timerMode: payload.routine.timerMode,
            pomodoroFocusMinutes: payload.routine.pomodoroFocusMinutes,
            pomodoroBreakMinutes: payload.routine.pomodoroBreakMinutes,
            reviewIntervalsDays: payload.routine.reviewIntervalsDays,
          },
          update: {
            objective: payload.objective,
            theme: payload.routine.theme,
            glassQuality: payload.routine.glassQuality,
            timezone: payload.routine.timezone,
            dailyHoursTarget: payload.goals.dailyHoursTarget,
            weeklyHoursTarget: payload.goals.weeklyHoursTarget,
            availableWeekdays: payload.goals.availableWeekdays,
            preferredPeriod: payload.routine.preferredPeriod,
            timerMode: payload.routine.timerMode,
            pomodoroFocusMinutes: payload.routine.pomodoroFocusMinutes,
            pomodoroBreakMinutes: payload.routine.pomodoroBreakMinutes,
            reviewIntervalsDays: payload.routine.reviewIntervalsDays,
          },
        });

        for (const sub of payload.subjects) {
          const existing = await tx.subject.findFirst({
            where: {
              userId,
              name: { equals: sub.name.trim(), mode: 'insensitive' },
            },
          });
          if (!existing) {
            await tx.subject.create({
              data: {
                userId,
                name: sub.name.trim(),
                color: sub.color,
                icon: sub.icon,
                priority: sub.priority,
                weight: sub.weight,
              },
            });
          }
        }

        if (payload.exam.hasExamDate && payload.exam.examDateIso) {
          await tx.exam.updateMany({
            where: { userId, isPrimary: true },
            data: { isPrimary: false },
          });
          await tx.exam.create({
            data: {
              userId,
              title: payload.exam.examTitle || 'Prova Principal',
              institution: payload.exam.institution || null,
              targetDate: new Date(payload.exam.examDateIso),
              isPrimary: true,
            },
          });
        }

        const existingDaily = await tx.studyGoal.findFirst({
          where: { userId, periodType: 'DAILY', metricType: 'NET_HOURS' },
        });
        if (existingDaily) {
          await tx.studyGoal.update({
            where: { id: existingDaily.id },
            data: { targetValue: payload.goals.dailyHoursTarget },
          });
        } else {
          await tx.studyGoal.create({
            data: {
              userId,
              title: 'Meta diária de horas líquidas',
              periodType: 'DAILY',
              metricType: 'NET_HOURS',
              targetValue: payload.goals.dailyHoursTarget,
              startsAt: new Date(),
            },
          });
        }

        const existingWeekly = await tx.studyGoal.findFirst({
          where: { userId, periodType: 'WEEKLY', metricType: 'NET_HOURS' },
        });
        if (existingWeekly) {
          await tx.studyGoal.update({
            where: { id: existingWeekly.id },
            data: { targetValue: payload.goals.weeklyHoursTarget },
          });
        } else {
          await tx.studyGoal.create({
            data: {
              userId,
              title: 'Meta semanal de horas líquidas',
              periodType: 'WEEKLY',
              metricType: 'NET_HOURS',
              targetValue: payload.goals.weeklyHoursTarget,
              startsAt: new Date(),
            },
          });
        }
      });
    },
  };
}
