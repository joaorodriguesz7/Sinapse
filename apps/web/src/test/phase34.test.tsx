import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { AppRoutes } from '@/App';

vi.mock('@/components/RouteGuards', () => ({
  AuthLoadingScreen: () => <div>loading</div>,
  RedirectIfAuthenticated: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  RequireAuthForOnboarding: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  RequireAuthAndOnboarding: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 640, height: 240 }}>{children}</div>
    ),
  };
});

vi.mock('@fullcalendar/react', () => ({
  default: ({
    events = [],
  }: {
    events?: Array<{ id: string; title: string }>;
  }) => (
    <div data-testid="mock-fullcalendar">
      {events.map((ev) => (
        <div key={ev.id}>{ev.title}</div>
      ))}
    </div>
  ),
}));

function renderAt(initialRoute: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider initialUser={null}>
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

describe('Sinapse Web — Fases 3 e 4 Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renderiza /app/calendario com resumo, eventos e modal Liquid Glass de criação', async () => {
    renderAt('/app/calendario');
    expect(await screen.findByText('Calendário inteligente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semana' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mês' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hoje' })).toBeInTheDocument();
    expect(await screen.findByTestId('mock-fullcalendar')).toBeInTheDocument();
    expect(await screen.findByText(/Bloco Teoria — Controle Concentrado/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Novo evento/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('permite avançar ciclo em /app/ciclo e completar revisões em /app/revisoes', async () => {
    renderAt('/app/ciclo');
    expect(await screen.findByRole('heading', { name: 'Ciclo de estudos' })).toBeInTheDocument();
    expect(await screen.findByText('Ciclo Principal — Edital Base')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Avançar etapa/i }));

    renderAt('/app/revisoes');
    expect(await screen.findByRole('heading', { name: 'Revisões espaçadas' })).toBeInTheDocument();
    expect(await screen.findByText(/Remédios Constitucionais/i)).toBeInTheDocument();
  });

  it('renderiza /app/questoes, /app/caderno-erros e /app/desempenho com heatmap e gráficos', async () => {
    renderAt('/app/questoes');
    expect(await screen.findByRole('heading', { name: 'Questões e simulados' })).toBeInTheDocument();
    expect(await screen.findByText(/Histórico de baterias/i)).toBeInTheDocument();

    renderAt('/app/caderno-erros');
    expect(await screen.findByRole('heading', { name: 'Caderno de erros' })).toBeInTheDocument();
    expect(
      await screen.findByText(/Legitimidade de Governador x Mesa da Assembleia na ADI/i),
    ).toBeInTheDocument();

    renderAt('/app/desempenho');
    expect((await screen.findAllByRole('heading', { name: 'Desempenho' })).length).toBeGreaterThan(
      0,
    );
    expect(await screen.findByText('Evolução e indicadores')).toBeInTheDocument();
    expect(
      await screen.findByLabelText('Heatmap de consistência diária'),
    ).toBeInTheDocument();
    const exportBtn = screen.getByRole('button', { name: /Exportar/i });
    expect(exportBtn).toBeInTheDocument();
    fireEvent.click(exportBtn);
    expect(await screen.findByRole('button', { name: 'CSV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'JSON' })).toBeInTheDocument();
  });
});
