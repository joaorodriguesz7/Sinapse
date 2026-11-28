import { useQuery } from '@tanstack/react-query';
import type { DashboardPeriod } from '@sinapse/shared';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { fetchDashboardSummary } from '@/services/dashboard.service';

export function useDashboardData(period: DashboardPeriod) {
  const { profile, recordedDemoSessions } = useWorkspace();

  const extraSecondsToday = recordedDemoSessions.reduce((acc, s) => acc + s.netSeconds, 0);

  return useQuery({
    queryKey: ['dashboard-summary', period, profile?.completedAtIso ?? 'default', extraSecondsToday],
    queryFn: () => fetchDashboardSummary(period, profile, extraSecondsToday),
    staleTime: 30_000,
    retry: false,
  });
}
