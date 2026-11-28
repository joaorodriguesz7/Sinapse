import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { computeNetStudySeconds, type AuthUser, type DashboardPeriod } from '@sinapse/shared';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { buildLocalDemoDashboard, buildLocalOnboardingPreview } from '@/services/demo-data';
import { AppRoutes } from '@/App';

vi.mock('@/services/dashboard.service', () => ({
  fetchDashboardSummary: vi.fn(async (period: DashboardPeriod) => buildLocalDemoDashboard(period)),
  submitOnboardingPreview: vi.fn(async (payload) => buildLocalOnboardingPreview(payload)),
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 220 }}>{children}</div>
    ),
  };
});

function createTestUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-e2e-1',
    email: 'estudante@sinapse.app',
    name: 'Estudante Teste',
    avatarUrl: null,
    onboardingCompletedAt: '2026-11-28T18:00:00.000Z',
    createdAt: '2026-11-28T17:50:00.000Z',
    preferences: {
      objective: 'PUBLIC_EXAM',
      theme: 'DARK',
      glassQuality: 'HIGH',
      reducedMotion: false,
      timezone: 'America/Sao_Paulo',
      dailyHoursTarget: 3,
      weeklyHoursTarget: 18,
      availableWeekdays: [1, 2, 3, 4, 5, 6],
      preferredPeriod: 'MORNING',
      timerMode: 'POMODORO',
      pomodoroFocusMinutes: 50,
      pomodoroBreakMinutes: 10,
      reviewIntervalsDays: [1, 7, 15, 30, 60],
    },
    ...overrides,
  };
}

function renderAt(initialRoute: string, initialUser: AuthUser | null = null) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider initialUser={initialUser}>
          <ThemeProvider>
            <WorkspaceProvider>
              <MemoryRouter initialEntries={[initialRoute]}>
                <AppRoutes />
              </MemoryRouter>
            </WorkspaceProvider>
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </MotionConfig>,
  );
}

describe('Sinapse Web — Fluxo Obrigatório de Conta, Onboarding e Dashboard', () => {
  it('renderiza Landing Page sem bypass sem conta e direciona "Começar agora" para /cadastro', async () => {
    renderAt('/');
    expect(screen.getByText('O seu futuro começa com foco.')).toBeInTheDocument();
    expect(screen.getAllByText(/Domine sua rotina, supere seus limites\./i).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByText(/Explorar sem conta/i)).not.toBeInTheDocument();

    const startButtons = screen.getAllByRole('button', { name: /Começar agora/i });
    expect(startButtons.length).toBeGreaterThan(0);
    fireEvent.click(startButtons[0]!);

    expect(await screen.findByText('Criar conta no Sinapse')).toBeInTheDocument();
  });

  it('bloqueia acesso direto a /app e /onboarding sem conta autenticada', async () => {
    renderAt('/app');
    expect(await screen.findByText('Entrar no Sinapse')).toBeInTheDocument();
    expect(screen.queryByText('Horas líquidas hoje')).not.toBeInTheDocument();

    renderAt('/onboarding');
    expect(await screen.findByText('Criar conta no Sinapse')).toBeInTheDocument();
  });

  it('redireciona conta recém-criada sem onboarding para as 5 etapas obrigatórias antes do Dashboard', async () => {
    const newUser = createTestUser({ onboardingCompletedAt: null });
    renderAt('/app', newUser);

    expect(await screen.findByText('Etapa 1 de 5')).toBeInTheDocument();
    expect(screen.getByText('Qual é o seu objetivo?')).toBeInTheDocument();
    expect(screen.queryByText(/Ir direto ao Dashboard/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(await screen.findByText('Etapa 2 de 5')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(await screen.findByText('Etapa 3 de 5')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(await screen.findByText('Etapa 4 de 5')).toBeInTheDocument();
    expect(screen.queryByText(/Pular e começar agora/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(await screen.findByText('Etapa 5 de 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Gerar meu Dashboard/i })).toBeInTheDocument();
  });

  it('renderiza o Dashboard Bento Grid com os 5 hubs para conta autenticada e configurada', async () => {
    const readyUser = createTestUser();
    renderAt('/app', readyUser);

    expect(await screen.findByText('Horas líquidas hoje')).toBeInTheDocument();
    expect(screen.queryByText(/modo demonstração/i)).not.toBeInTheDocument();
    expect(screen.getAllByText('Início').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Planejamento').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Disciplinas').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Revisões').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Desempenho').length).toBeGreaterThan(0);
    expect(screen.getByText('Horas na semana')).toBeInTheDocument();
    expect(screen.getByText('Planejamento do dia')).toBeInTheDocument();
    expect(screen.getByText('Próximas revisões')).toBeInTheDocument();
    expect(screen.getByText('Contagem regressiva')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Iniciar sessão rápida/i })).toBeInTheDocument();
  });

  it('calcula horas líquidas no frontend sem contar intervalos pausados', () => {
    const start = 1_000_000;
    const net = computeNetStudySeconds(
      start,
      start + 120_000,
      [{ pausedAtMs: start + 30_000, resumedAtMs: start + 75_000 }],
      null,
    );
    expect(net).toBe(75);
  });
});
