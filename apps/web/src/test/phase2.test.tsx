import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('Sinapse Web — Fase 2 Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renderiza páginas de Login (/entrar) e Cadastro (/cadastro)', async () => {
    renderAt('/entrar');
    expect(await screen.findByText('Entrar no Sinapse')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Entrar no workspace/i })).toBeInTheDocument();

    renderAt('/cadastro');
    expect(await screen.findByText('Criar conta no Sinapse')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Criar conta e configurar/i })).toBeInTheDocument();
  });

  it('permite gerenciar disciplinas e importar CSV em /app/disciplinas', async () => {
    renderAt('/app/disciplinas');
    expect(await screen.findByText('Disciplinas e Assuntos')).toBeInTheDocument();
    expect(await screen.findByText('Direito Constitucional')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Importar CSV/i }));
    expect(await screen.findByText('Importar edital por CSV')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Carregar exemplo de edital/i }));
    fireEvent.click(screen.getByRole('button', { name: /Importar disciplinas/i }));

    expect(await screen.findByText(/Direito Tributário/i)).toBeInTheDocument();
  });

  it('permite iniciar e finalizar sessão no cronômetro e registrar sessão manual em /app/sessoes', async () => {
    renderAt('/app/sessoes');
    expect(await screen.findByText('Sessão de Estudos')).toBeInTheDocument();

    const startBtn = screen.getByRole('button', { name: /Iniciar sessão líquida/i });
    await waitFor(() => expect(startBtn).not.toBeDisabled());

    fireEvent.click(startBtn);
    expect(await screen.findByRole('button', { name: /Finalizar sessão/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Finalizar sessão/i }));
    expect(await screen.findByRole('button', { name: /Iniciar sessão líquida/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Registro manual/i }));
    expect(await screen.findByText('Registro manual de sessão')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Salvar registro/i }));
    expect(await screen.findAllByText('Manual')).not.toHaveLength(0);
  });

  it('permite criar e visualizar metas em /app/metas', async () => {
    renderAt('/app/metas');
    expect(await screen.findByText('Metas de Estudo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Nova meta/i }));
    expect(await screen.findByText('Nova meta de estudo')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Ex\.: Fechar 25h líquidas na semana/i), {
      target: { value: 'Meta intensiva de revisão' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Criar meta/i }));

    expect(await screen.findByText('Meta intensiva de revisão')).toBeInTheDocument();
  });
});
