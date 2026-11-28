import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LiquidGlassFilterDefs } from '@sinapse/ui';
import { BrandSplash } from '@/components/BrandSplash';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { ModulePlaceholderPage } from '@/features/workspace/ModulePlaceholderPage';
import { SettingsPage } from '@/features/workspace/SettingsPage';
import { AppShell } from '@/layouts/AppShell';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />

      <Route path="/app" element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route
          path="sessoes"
          element={
            <ModulePlaceholderPage
              title="Sessão de estudos"
              phase="Fase 2 — Cronômetro completo & Histórico"
              description="O cronômetro rápido baseado em timestamps reais e pausas já está funcional pelo botão Iniciar sessão. Na Fase 2, esta tela centralizará modo tela cheia, registro manual e histórico persistido no PostgreSQL."
              plannedCapabilities={[
                'Modo foco em tela cheia',
                'Pomodoro personalizável por perfil',
                'Registro manual de sessões retroativas',
                'Histórico completo com anotações e filtro',
              ]}
            />
          }
        />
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
        <Route
          path="disciplinas"
          element={
            <ModulePlaceholderPage
              title="Disciplinas e assuntos"
              phase="Fase 2 — Edital verticalizado & CSV"
              description="Gerenciamento completo de disciplinas com cores, pesos, prioridades, árvore hierárquica de assuntos e importação de editais via CSV."
              plannedCapabilities={[
                'Assuntos hierárquicos (edital completo)',
                'Importação em lote por CSV',
                'Horas, questões e acertos por matéria',
                'Percentual automático de conclusão',
              ]}
            />
          }
        />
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
        <Route
          path="metas"
          element={
            <ModulePlaceholderPage
              title="Metas e produtividade"
              phase="Fase 2 — Metas conectadas ao PostgreSQL"
              description="Criação de metas diárias, semanais, mensais, por disciplina, volume de questões, acurácia e conclusão de conteúdo."
              plannedCapabilities={[
                'Metas por horas, questões, acertos e edital',
                'Histórico de metas cumpridas',
                'Sequência discreta de dias estudados',
                'Acompanhamento em tempo real no Dashboard',
              ]}
            />
          }
        />
        <Route path="configuracoes" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <WorkspaceProvider>
            <LiquidGlassFilterDefs />
            <BrandSplash />
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </WorkspaceProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
export default App;
