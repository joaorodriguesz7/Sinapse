import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LiquidGlassSurface, SinapseLogo, Skeleton } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';

export function AuthLoadingScreen() {
  return (
    <div className="sinapse-ambient-backdrop flex min-h-screen items-center justify-center bg-[var(--sinapse-bg-canvas)] px-4">
      <LiquidGlassSurface variant="modal" className="w-full max-w-sm space-y-4 p-6 text-center">
        <div className="flex justify-center">
          <SinapseLogo size={26} showWordmark animated />
        </div>
        <div className="space-y-2.5">
          <Skeleton className="mx-auto h-3.5 w-48" />
          <Skeleton className="mx-auto h-3 w-36" />
        </div>
        <p className="text-xs text-[var(--sinapse-text-secondary)]">
          Carregando seu workspace...
        </p>
      </LiquidGlassSurface>
    </div>
  );
}

export function RequireAuthForOnboarding({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/cadastro" replace state={{ from: '/onboarding' }} />;
  }

  return <>{children}</>;
}

export function RequireAuthAndOnboarding({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, isAuthenticated, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/entrar"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (!user?.onboardingCompletedAt) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={user?.onboardingCompletedAt ? '/app' : '/onboarding'} replace />;
  }

  return <>{children}</>;
}
