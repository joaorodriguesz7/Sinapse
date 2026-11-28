import { useQuery } from '@tanstack/react-query';
import type { DashboardPeriod } from '@sinapse/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { fetchDashboardSummary } from '@/services/dashboard.service';

export function useDashboardData(period: DashboardPeriod) {
  const { isAuthenticated, user } = useAuth();
  const { profile, recordedDemoSessions } = useWorkspace();

  const extraSecondsToday = recordedDemoSessions.reduce((acc, s) => acc + s.netSeconds, 0);

  return useQuery({
    queryKey: [
      'dashboard-summary',
      period,
      isAuthenticated ? user?.id : 'demo',
      profile?.completedAtIso ?? 'default',
      extraSecondsToday,
    ],
    queryFn: () => fetchDashboardSummary(period, profile, extraSecondsToday, isAuthenticated),
    staleTime: 15_000,
    retry: false,
  });
}
