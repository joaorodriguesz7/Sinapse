import type {
  DashboardPeriod,
  DashboardSummary,
  OnboardingPayload,
  OnboardingPreviewResponse,
} from '@sinapse/shared';
import type { StoredWorkspaceProfile } from '@/contexts/WorkspaceContext';
import { apiRequest, HAS_CONFIGURED_API } from './api-client';
import {
  buildLocalDemoDashboard,
  buildLocalOnboardingPreview,
  mergeDashboardWithProfile,
} from './demo-data';

export async function fetchDashboardSummary(
  period: DashboardPeriod,
  profile: StoredWorkspaceProfile | null,
  extraSecondsToday: number,
): Promise<DashboardSummary> {
  let base: DashboardSummary;

  if (!HAS_CONFIGURED_API) {
    base = buildLocalDemoDashboard(period);
  } else {
    try {
      base = await apiRequest<DashboardSummary>(`/api/v1/dashboard/demo?period=${period}`);
    } catch {
      base = buildLocalDemoDashboard(period);
    }
  }

  return mergeDashboardWithProfile(base, profile, extraSecondsToday);
}

export async function submitOnboardingPreview(
  payload: OnboardingPayload,
): Promise<OnboardingPreviewResponse> {
  if (!HAS_CONFIGURED_API) {
    return buildLocalOnboardingPreview(payload);
  }

  try {
    return await apiRequest<OnboardingPreviewResponse>('/api/v1/onboarding/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    return buildLocalOnboardingPreview(payload);
  }
}
