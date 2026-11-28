import type { FastifyInstance } from 'fastify';
import { createAuthController } from '../controllers/auth.controller.js';
import { createDashboardController } from '../controllers/dashboard.controller.js';
import { createGoalController } from '../controllers/goal.controller.js';
import { createStudySessionController } from '../controllers/study-session.controller.js';
import { createSubjectController } from '../controllers/subject.controller.js';
import type { AppRepositories } from '../repositories/contracts.js';
import { AuthService } from '../services/auth.service.js';
import { DashboardService } from '../services/dashboard.service.js';
import { GoalService } from '../services/goal.service.js';
import { StudySessionService } from '../services/study-session.service.js';
import { SubjectService } from '../services/subject.service.js';
import { registerAuthRoutes } from './auth.routes.js';
import { registerDashboardDemoRoutes } from './dashboard-demo.routes.js';
import { registerDashboardRoutes } from './dashboard.routes.js';
import { registerGoalRoutes } from './goal.routes.js';
import { registerHealthRoutes } from './health.routes.js';
import { registerOnboardingPreviewRoutes } from './onboarding-preview.routes.js';
import { registerStudySessionRoutes } from './study-session.routes.js';
import { registerSubjectRoutes } from './subject.routes.js';

export async function registerRoutes(
  app: FastifyInstance,
  repositories: AppRepositories,
): Promise<void> {
  await registerHealthRoutes(app);
  await registerDashboardDemoRoutes(app);
  await registerOnboardingPreviewRoutes(app, repositories.onboarding);

  const authService = new AuthService(repositories.auth);
  const subjectService = new SubjectService(
    repositories.subjects,
    repositories.sessions,
    repositories.dashboard,
  );
  const sessionService = new StudySessionService(repositories.sessions, repositories.subjects);
  const goalService = new GoalService(
    repositories.goals,
    repositories.subjects,
    repositories.sessions,
    repositories.dashboard,
    repositories.auth,
  );
  const dashboardService = new DashboardService(
    repositories.auth,
    repositories.subjects,
    repositories.sessions,
    repositories.dashboard,
  );

  await registerAuthRoutes(app, createAuthController(authService));
  await registerSubjectRoutes(app, createSubjectController(subjectService));
  await registerStudySessionRoutes(app, createStudySessionController(sessionService));
  await registerGoalRoutes(app, createGoalController(goalService));
  await registerDashboardRoutes(app, createDashboardController(dashboardService));
}
