import { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LiquidGlassFilterDefs, Skeleton } from '@sinapse/ui';
import { BrandSplash } from '@/components/BrandSplash';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { SettingsPage } from '@/features/workspace/SettingsPage';
import { AppShell } from '@/layouts/AppShell';

const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const SubjectsPage = lazy(() =>
  import('@/features/subjects/SubjectsPage').then((m) => ({ default: m.SubjectsPage })),
);
const StudySessionsPage = lazy(() =>
  import('@/features/sessions/StudySessionsPage').then((m) => ({
    default: m.StudySessionsPage,
  })),
);
const GoalsPage = lazy(() =>
  import('@/features/goals/GoalsPage').then((m) => ({ default: m.GoalsPage })),
);
const CalendarPage = lazy(() =>
  import('@/features/calendar/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const StudyCyclePage = lazy(() =>
  import('@/features/cycle/StudyCyclePage').then((m) => ({ default: m.StudyCyclePage })),
);
const ReviewsPage = lazy(() =>
  import('@/features/reviews/ReviewsPage').then((m) => ({ default: m.ReviewsPage })),
);
const QuestionsPage = lazy(() =>
  import('@/features/questions/QuestionsPage').then((m) => ({ default: m.QuestionsPage })),
);
const MistakesPage = lazy(() =>
  import('@/features/mistakes/MistakesPage').then((m) => ({ default: m.MistakesPage })),
);
const AnalyticsPage = lazy(() =>
  import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

function RouteFallback() {
  return (
    <div className="space-y-4 p-2">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/entrar" element={<LoginPage />} />
        <Route path="/cadastro" element={<RegisterPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />

        <Route path="/app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="sessoes" element={<StudySessionsPage />} />
          <Route path="calendario" element={<CalendarPage />} />
          <Route path="disciplinas" element={<SubjectsPage />} />
          <Route path="ciclo" element={<StudyCyclePage />} />
          <Route path="questoes" element={<QuestionsPage />} />
          <Route path="caderno-erros" element={<MistakesPage />} />
          <Route path="revisoes" element={<ReviewsPage />} />
          <Route path="desempenho" element={<AnalyticsPage />} />
          <Route path="metas" element={<GoalsPage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeProvider>
            <WorkspaceProvider>
              <LiquidGlassFilterDefs />
              <BrandSplash />
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </WorkspaceProvider>
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
export default App;
