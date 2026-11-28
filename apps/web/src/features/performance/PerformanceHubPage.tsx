import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, BarChart3, CheckSquare, History } from 'lucide-react';
import { LiquidGlassSurface } from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';
import { MistakesPage } from '@/features/mistakes/MistakesPage';
import { QuestionsPage } from '@/features/questions/QuestionsPage';
import { StudySessionsPage } from '@/features/sessions/StudySessionsPage';

export type PerformanceTab = 'overview' | 'questions' | 'mistakes' | 'history';

const TABS: Array<{ id: PerformanceTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Visão geral', icon: BarChart3 },
  { id: 'questions', label: 'Questões', icon: CheckSquare },
  { id: 'mistakes', label: 'Caderno de erros', icon: AlertTriangle },
  { id: 'history', label: 'Histórico de sessões', icon: History },
];

export function PerformanceHubPage({
  defaultTab = 'overview',
}: {
  defaultTab?: PerformanceTab;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') as PerformanceTab | null;
  const [activeTab, setActiveTab] = useState<PerformanceTab>(tabFromUrl ?? defaultTab);

  useEffect(() => {
    if (tabFromUrl && ['overview', 'questions', 'mistakes', 'history'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    } else {
      setActiveTab(defaultTab);
    }
  }, [tabFromUrl, defaultTab]);

  const handleSelectTab = (tab: PerformanceTab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true });
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--sinapse-text-secondary)]">
              Evolução, acertos, erros e histórico
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Desempenho
            </h1>
          </div>

          <LiquidGlassSurface variant="pill" className="inline-flex flex-wrap gap-1 rounded-2xl p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-[var(--sinapse-accent)] font-semibold text-[#09090B] shadow-sm'
                      : 'text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </LiquidGlassSurface>
        </div>

        {activeTab === 'overview' ? <AnalyticsPage embedded /> : null}
        {activeTab === 'questions' ? <QuestionsPage embedded /> : null}
        {activeTab === 'mistakes' ? <MistakesPage embedded /> : null}
        {activeTab === 'history' ? <StudySessionsPage embedded /> : null}
      </div>
    </PageTransition>
  );
}
