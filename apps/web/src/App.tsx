import { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LiquidGlassFilterDefs, Skeleton } from '@sinapse/ui';
import { BrandSplash } from '@/components/BrandSplash';
import {
  RedirectIfAuthenticated,
  RequireAuthAndOnboarding,
  RequireAuthForOnboarding,
} from '@/components/RouteGuards';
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
const ReviewsPage = lazy(() =>
  import('@/features/reviews/ReviewsPage').then((m) => ({ default: m.ReviewsPage })),
);
const PlanningHubPage = lazy(() =>
  import('@/features/planning/PlanningHubPage').then((m) => ({
    default: m.PlanningHubPage,
  })),
);
const PerformanceHubPage = lazy(() =>
  import('@/features/performance/PerformanceHubPage').then((m) => ({
    default: m.PerformanceHubPage,
  })),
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
        <Route
          path="/entrar"
          element={
            <RedirectIfAuthenticated>
              <LoginPage />
            </RedirectIfAuthenticated>
          }
        />
        <Route
          path="/cadastro"
          element={
            <RedirectIfAuthenticated>
              <RegisterPage />
            </RedirectIfAuthenticated>
          }
        />
        <Route
          path="/onboarding"
          element={
            <RequireAuthForOnboarding>
              <OnboardingPage />
            </RequireAuthForOnboarding>
          }
        />

        <Route
          path="/app"
          element={
            <RequireAuthAndOnboarding>
              <AppShell />
            </RequireAuthAndOnboarding>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="planejamento" element={<PlanningHubPage />} />
          <Route path="calendario" element={<PlanningHubPage defaultTab="calendar" />} />
          <Route path="ciclo" element={<PlanningHubPage defaultTab="cycle" />} />
          <Route path="metas" element={<PlanningHubPage defaultTab="goals" />} />
          <Route path="disciplinas" element={<SubjectsPage />} />
          <Route path="revisoes" element={<ReviewsPage />} />
          <Route path="desempenho" element={<PerformanceHubPage />} />
          <Route path="questoes" element={<PerformanceHubPage defaultTab="questions" />} />
          <Route path="caderno-erros" element={<PerformanceHubPage defaultTab="mistakes" />} />
          <Route path="sessoes" element={<StudySessionsPage />} />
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
