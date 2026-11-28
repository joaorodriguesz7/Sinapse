import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Repeat, Target } from 'lucide-react';
import { LiquidGlassSurface } from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { StudyCyclePage } from '@/features/cycle/StudyCyclePage';
import { GoalsPage } from '@/features/goals/GoalsPage';
import { useStudyProfile } from '@/hooks/useStudyProfile';

export type PlanningTab = 'calendar' | 'cycle' | 'goals';

const TABS: Array<{ id: PlanningTab; label: string; icon: typeof Calendar }> = [
  { id: 'calendar', label: 'Calendário', icon: Calendar },
  { id: 'cycle', label: 'Ciclo de estudos', icon: Repeat },
  { id: 'goals', label: 'Metas', icon: Target },
];

export function PlanningHubPage({ defaultTab = 'calendar' }: { defaultTab?: PlanningTab }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isExamFocused } = useStudyProfile();

  const tabFromUrl = searchParams.get('tab') as PlanningTab | null;
  const [activeTab, setActiveTab] = useState<PlanningTab>(tabFromUrl ?? defaultTab);

  useEffect(() => {
    if (tabFromUrl && ['calendar', 'cycle', 'goals'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    } else {
      setActiveTab(defaultTab);
    }
  }, [tabFromUrl, defaultTab]);

  const handleSelectTab = (tab: PlanningTab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'calendar' ? {} : { tab }, { replace: true });
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--sinapse-text-secondary)]">
              {isExamFocused
                ? 'Agenda, simulados, ciclo e metas'
                : 'Agenda semanal, rotação e metas'}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Planejamento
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

        {activeTab === 'calendar' ? <CalendarPage embedded /> : null}
        {activeTab === 'cycle' ? <StudyCyclePage embedded /> : null}
        {activeTab === 'goals' ? <GoalsPage embedded /> : null}
      </div>
    </PageTransition>
  );
}
