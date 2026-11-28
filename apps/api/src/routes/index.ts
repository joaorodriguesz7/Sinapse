import type { FastifyInstance } from 'fastify';
import { registerDashboardDemoRoutes } from './dashboard-demo.routes.js';
import { registerHealthRoutes } from './health.routes.js';
import { registerOnboardingPreviewRoutes } from './onboarding-preview.routes.js';

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  await registerHealthRoutes(app);
  await registerDashboardDemoRoutes(app);
  await registerOnboardingPreviewRoutes(app);
}
