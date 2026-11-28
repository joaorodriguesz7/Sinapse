import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { computeNetStudySeconds } from '@sinapse/shared';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { AppRoutes } from '@/App';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 220 }}>{children}</div>
    ),
  };
});

function renderAt(initialRoute: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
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

describe('Sinapse Web — Fase 1 Smoke Tests', () => {
  it('renderiza a Landing Page com headline e CTA oficiais', () => {
    renderAt('/');
    expect(screen.getByText('O seu futuro começa com foco.')).toBeInTheDocument();
    expect(screen.getAllByText(/Domine sua rotina, supere seus limites\./i).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText(
        'Organize seus estudos, acompanhe sua evolução e transforme disciplina em resultados.',
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Começar agora/i }).length).toBeGreaterThan(0);
  });

  it('navega pelas etapas do Onboarding Interativo', async () => {
    renderAt('/onboarding');
    expect(screen.getByText('Qual é o seu objetivo?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(await screen.findByText('Defina sua meta de estudos')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(await screen.findByText('Cadastre suas disciplinas')).toBeInTheDocument();
  });

  it('renderiza o Dashboard Bento Grid com selo explícito de demonstração e indicadores', async () => {
    renderAt('/app');

    expect(await screen.findByText('Horas líquidas hoje')).toBeInTheDocument();
    expect(screen.getByText(/modo demonstração/i)).toBeInTheDocument();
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
