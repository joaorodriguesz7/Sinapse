import type { FastifyInstance } from 'fastify';
import { createAnalyticsController } from '../controllers/analytics.controller.js';
import { createAuthController } from '../controllers/auth.controller.js';
import { createCalendarController } from '../controllers/calendar.controller.js';
import { createDashboardController } from '../controllers/dashboard.controller.js';
import { createGoalController } from '../controllers/goal.controller.js';
import { createMistakeController } from '../controllers/mistake.controller.js';
import { createQuestionController } from '../controllers/question.controller.js';
import { createReviewController } from '../controllers/review.controller.js';
import { createStudyCycleController } from '../controllers/study-cycle.controller.js';
import { createStudySessionController } from '../controllers/study-session.controller.js';
import { createSubjectController } from '../controllers/subject.controller.js';
import type { AppRepositories } from '../repositories/contracts.js';
import { AnalyticsService } from '../services/analytics.service.js';
import { AuthService } from '../services/auth.service.js';
import { CalendarService } from '../services/calendar.service.js';
import { DashboardService } from '../services/dashboard.service.js';
import { GoalService } from '../services/goal.service.js';
import { MistakeService } from '../services/mistake.service.js';
import { QuestionService } from '../services/question.service.js';
import { ReviewService } from '../services/review.service.js';
import { StudyCycleService } from '../services/study-cycle.service.js';
import { StudySessionService } from '../services/study-session.service.js';
import { SubjectService } from '../services/subject.service.js';
import { registerAnalyticsRoutes } from './analytics.routes.js';
import { registerAuthRoutes } from './auth.routes.js';
import { registerCalendarRoutes } from './calendar.routes.js';
import { registerDashboardDemoRoutes } from './dashboard-demo.routes.js';
import { registerDashboardRoutes } from './dashboard.routes.js';
import { registerGoalRoutes } from './goal.routes.js';
import { registerHealthRoutes } from './health.routes.js';
import { registerMistakeRoutes } from './mistake.routes.js';
import { registerOnboardingPreviewRoutes } from './onboarding-preview.routes.js';
import { registerQuestionRoutes } from './question.routes.js';
import { registerReviewRoutes } from './review.routes.js';
import { registerStudyCycleRoutes } from './study-cycle.routes.js';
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
    repositories.reviews,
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
  const calendarService = new CalendarService(
    repositories.calendar,
    repositories.subjects,
    repositories.sessions,
  );
  const cycleService = new StudyCycleService(repositories.cycles, repositories.subjects);
  const reviewService = new ReviewService(repositories.reviews, repositories.subjects);
  const questionService = new QuestionService(repositories.questions, repositories.subjects);
  const mistakeService = new MistakeService(
    repositories.mistakes,
    repositories.subjects,
    repositories.questions,
  );
  const analyticsService = new AnalyticsService(
    repositories.auth,
    repositories.subjects,
    repositories.sessions,
    repositories.questions,
    repositories.reviews,
    repositories.goals,
    repositories.mistakes,
    repositories.calendar,
  );

  await registerAuthRoutes(app, createAuthController(authService));
  await registerSubjectRoutes(app, createSubjectController(subjectService));
  await registerStudySessionRoutes(app, createStudySessionController(sessionService));
  await registerGoalRoutes(app, createGoalController(goalService));
  await registerDashboardRoutes(app, createDashboardController(dashboardService));
  await registerCalendarRoutes(app, createCalendarController(calendarService));
  await registerStudyCycleRoutes(app, createStudyCycleController(cycleService));
  await registerReviewRoutes(app, createReviewController(reviewService));
  await registerQuestionRoutes(app, createQuestionController(questionService));
  await registerMistakeRoutes(app, createMistakeController(mistakeService));
  await registerAnalyticsRoutes(app, createAnalyticsController(analyticsService));
}
