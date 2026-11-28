import type { DashboardPeriod, DashboardSummary } from '@sinapse/shared';
import { buildApiDemoDashboard } from '../repositories/demo-workspace.repository.js';

export function getDemoDashboardSummary(period: DashboardPeriod): DashboardSummary {
  return buildApiDemoDashboard(period);
}
