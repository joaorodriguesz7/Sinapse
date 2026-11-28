import {
  computeDaysUntil,
  type OnboardingPayload,
  type OnboardingPreviewResponse,
} from '@sinapse/shared';
import type { OnboardingRepository } from '../repositories/contracts.js';

export function generateOnboardingPreview(
  payload: OnboardingPayload,
): OnboardingPreviewResponse {
  const totalWeight = payload.subjects.reduce(
    (acc, subject) => acc + subject.weight * (0.7 + subject.priority * 0.15),
    0,
  );

  const weeklyMinutesTotal = Math.round(payload.goals.weeklyHoursTarget * 60);

  const subjectAllocations = payload.subjects.map((subject) => {
    const effectiveScore = subject.weight * (0.7 + subject.priority * 0.15);
    const ratio = totalWeight > 0 ? effectiveScore / totalWeight : 1 / payload.subjects.length;
    const weeklyMinutes = Math.max(30, Math.round(weeklyMinutesTotal * ratio));
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      color: subject.color,
      weeklyMinutes,
      sharePercent: Number((ratio * 100).toFixed(1)),
    };
  });

  const daysUntilExam =
    payload.exam.hasExamDate && payload.exam.examDateIso
      ? computeDaysUntil(payload.exam.examDateIso)
      : null;

  const projectedTotalHoursUntilExam =
    daysUntilExam !== null
      ? Number(((daysUntilExam / 7) * payload.goals.weeklyHoursTarget).toFixed(1))
      : null;

  const activeDaysCount = Math.max(1, payload.goals.availableWeekdays.length);
  const recommendedDailyMinutes = Math.round(weeklyMinutesTotal / activeDaysCount);

  return {
    generatedAtIso: new Date().toISOString(),
    objective: payload.objective,
    recommendedWeeklyHours: payload.goals.weeklyHoursTarget,
    recommendedDailyMinutes,
    daysUntilExam,
    projectedTotalHoursUntilExam,
    subjectAllocations,
    reviewScheduleDays: payload.routine.reviewIntervalsDays,
    timezone: payload.routine.timezone,
  };
}

export async function completeUserOnboarding(
  onboardingRepo: OnboardingRepository,
  userId: string,
  payload: OnboardingPayload,
): Promise<OnboardingPreviewResponse> {
  await onboardingRepo.saveCompletedOnboarding(userId, payload);
  return generateOnboardingPreview(payload);
}
