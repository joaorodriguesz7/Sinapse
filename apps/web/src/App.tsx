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
import { ModulePlaceholderPage } from '@/features/workspace/ModulePlaceholderPage';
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
          <Route
            path="calendario"
            element={
              <ModulePlaceholderPage
                title="Calendário inteligente"
                phase="Fase 3 — Planejamento & FullCalendar"
                description="Visualizações mensal, semanal, diária e agenda com drag-and-drop, detecção de conflitos, comparativo planejado vs realizado e preparação para Google Calendar."
                plannedCapabilities={[
                  'Visualizações Mensal, Semanal, Diária e Agenda',
                  'Drag-and-drop e redimensionamento de blocos',
                  'Eventos recorrentes (RRULE) e lembretes',
                  'Modais Liquid Glass de criação e edição',
                ]}
              />
            }
          />
          <Route path="disciplinas" element={<SubjectsPage />} />
          <Route
            path="ciclo"
            element={
              <ModulePlaceholderPage
                title="Ciclo de estudos"
                phase="Fase 3 — Rotação ponderada contínua"
                description="Planejamento em ciclo baseado em pesos configuráveis que preserva o ponto exato de parada mesmo quando a rotina diária muda."
                plannedCapabilities={[
                  'Distribuição automática por peso e prioridade',
                  'Ordem de estudo personalizável',
                  'Continuidade automática de onde parou',
                  'Integração com frequência de revisões',
                ]}
              />
            }
          />
          <Route
            path="questoes"
            element={
              <ModulePlaceholderPage
                title="Questões e simulados"
                phase="Fase 4 — Desempenho em bancas"
                description="Registro de baterias de múltipla escolha e certo/errado com critério configurável de penalização por erro e análise por banca."
                plannedCapabilities={[
                  'Múltipla escolha e Certo/Errado',
                  'Penalização configurável para simulados',
                  'Filtro por banca organizadora e assunto',
                  'Integração direta com o Caderno de erros',
                ]}
              />
            }
          />
          <Route
            path="caderno-erros"
            element={
              <ModulePlaceholderPage
                title="Caderno de erros"
                phase="Fase 4 — Diagnóstico de falhas"
                description="Mapeamento estruturado das questões erradas, causa raiz e plano de correção vinculado às revisões espaçadas."
                plannedCapabilities={[
                  'Registro de causa raiz e correção',
                  'Vínculo com disciplina, assunto e simulado',
                  'Status de resolução do ponto fraco',
                  'Priorização automática nas revisões',
                ]}
              />
            }
          />
          <Route
            path="revisoes"
            element={
              <ModulePlaceholderPage
                title="Revisões espaçadas"
                phase="Fase 3 — Motor 24h · 7d · 15d · 30d · 60d"
                description="Geração automática de revisões após conclusão de assuntos, com visão unificada de atrasadas, do dia e futuras."
                plannedCapabilities={[
                  'Intervalos padrão 24h, 7d, 15d, 30d e 60d',
                  'Intervalos customizáveis por estudante',
                  'Avaliação de dificuldade pós-revisão',
                  'Central de pendentes, atrasadas e concluídas',
                ]}
              />
            }
          />
          <Route
            path="desempenho"
            element={
              <ModulePlaceholderPage
                title="Desempenho e Analytics"
                phase="Fase 4 — Visualizações avançadas"
                description="Análises detalhadas com gráfico de área, barras por disciplina, rosca, heatmap estilo GitHub, radar e evolução de acertos."
                plannedCapabilities={[
                  'Heatmap de consistência diária estilo GitHub',
                  'Radar de equilíbrio entre disciplinas',
                  'Planejado versus realizado e metas cumpridas',
                  'Exportação estruturada dos dados',
                ]}
              />
            }
          />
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
