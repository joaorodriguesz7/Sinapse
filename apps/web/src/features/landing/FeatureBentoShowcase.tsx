import { motion } from 'motion/react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  Repeat,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { Badge, SurfaceCard } from '@sinapse/ui';

const FEATURES = [
  {
    icon: Timer,
    title: 'Horas líquidas reais',
    description:
      'Cronômetro tradicional e Pomodoro baseado em timestamps. Pausas nunca inflam sua carga líquida e sessões sobrevivem a reloads.',
    badge: 'Precisão temporal',
    span: 'md:col-span-6',
    highlight: '03:42:18 líquidos · 0 pausas perdidas',
  },
  {
    icon: RotateCcw,
    title: 'Revisões espaçadas 24h · 7d · 15d · 30d · 60d',
    description:
      'Ao concluir um assunto do edital, o Sinapse agenda revisões automáticas com avaliação de dificuldade.',
    badge: 'Retenção ativa',
    span: 'md:col-span-6',
    highlight: '3 revisões prontas para hoje',
  },
  {
    icon: Repeat,
    title: 'Ciclo de estudos ponderado',
    description:
      'Configure peso, prioridade e ordem das disciplinas. Se o dia apertar, você retoma exatamente de onde parou.',
    badge: 'Continuidade',
    span: 'md:col-span-4',
    highlight: 'Retoma no item #3 sem atrasos',
  },
  {
    icon: CheckSquare,
    title: 'Questões & Caderno de erros',
    description:
      'Suporte a múltipla escolha, certo/errado com penalização por erro e mapeamento das causas de falha.',
    badge: 'Diagnóstico',
    span: 'md:col-span-4',
    highlight: '82,4% de acertos em FGV/Cebraspe',
  },
  {
    icon: Calendar,
    title: 'Calendário inteligente',
    description:
      'Planejado versus realizado, drag-and-drop, detecção de conflitos e arquitetura pronta para Google Calendar.',
    badge: 'Planejamento',
    span: 'md:col-span-4',
    highlight: 'Mensal, Semanal, Diária e Agenda',
  },
  {
    icon: BarChart3,
    title: 'Analytics editorial & Heatmap',
    description:
      'Evolução de horas, radar por disciplina, consistência diária estilo GitHub e histórico real persistido no banco.',
    badge: 'Dados reais',
    span: 'md:col-span-7',
    highlight: '6 visualizações interativas',
  },
  {
    icon: BookOpen,
    title: 'Edital verticalizado & CSV',
    description:
      'Organize disciplinas e subassuntos hierárquicos para enxergar o percentual exato concluído em cada matéria.',
    badge: 'Organização',
    span: 'md:col-span-5',
    highlight: 'Importação rápida de editais',
  },
];

export function FeatureBentoShowcase() {
  return (
    <section id="recursos" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="mb-12 max-w-2xl">
        <Badge tone="accent" className="mb-3">
          Arquitetura de Estudo
        </Badge>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] text-[var(--sinapse-text-primary)] sm:text-4xl">
          Cada ferramenta desenhada para eliminar atrito entre planejar e estudar.
        </h2>
        <p className="mt-3 text-base text-[var(--sinapse-text-secondary)]">
          Menos ruído visual, mais clareza operacional. Tudo conectado por disciplina, assunto e
          desempenho real.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className={feat.span}
            >
              <SurfaceCard interactive padding="lg" className="flex h-full flex-col justify-between gap-6">
                <div>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sinapse-border-strong)] bg-[var(--sinapse-bg-surface)] text-[var(--sinapse-accent)]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Badge tone="neutral">{feat.badge}</Badge>
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight text-[var(--sinapse-text-primary)]">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--sinapse-text-secondary)]">
                    {feat.description}
                  </p>
                </div>

                <div className="border-t border-[var(--sinapse-border)] pt-3.5 text-xs font-mono text-[var(--sinapse-text-secondary)]">
                  {feat.highlight}
                </div>
              </SurfaceCard>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
