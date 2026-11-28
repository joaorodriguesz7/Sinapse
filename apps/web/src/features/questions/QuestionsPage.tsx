import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { computeQuestionNetScore, createQuestionLogSchema } from '@sinapse/shared';
import { CheckCircle2, ChevronDown, ChevronUp, Plus, Target, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Badge, EmptyState, LiquidGlassSurface, Skeleton, SurfaceCard } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useStudyProfile } from '@/hooks/useStudyProfile';
import {
  createQuestionLog,
  deleteQuestionLog,
  fetchQuestionSummary,
  listQuestionLogs,
} from '@/services/questions.service';
import { listSubjects } from '@/services/subjects.service';

const questionFormSchema = z
  .object({
    subjectId: z.string().min(1, 'Selecione uma disciplina'),
    topicId: z.string().optional(),
    examBoard: z.string().max(80).optional(),
    format: z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE']).default('MULTIPLE_CHOICE'),
    totalQuestions: z.coerce.number().int().min(1).max(1000),
    correctCount: z.coerce.number().int().min(0),
    wrongCount: z.coerce.number().int().min(0),
    blankCount: z.coerce.number().int().min(0).default(0),
    penaltyPerWrong: z.coerce.number().min(0).max(2).default(0),
    durationMinutes: z.coerce.number().int().min(0).max(720).default(30),
    notes: z.string().max(1000).optional(),
  })
  .refine((v) => v.correctCount + v.wrongCount + v.blankCount === v.totalQuestions, {
    message: 'Acertos + erros + em branco deve igualar o total.',
    path: ['totalQuestions'],
  });

type QuestionFormValues = z.input<typeof questionFormSchema>;

export function QuestionsPage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated } = useAuth();
  const { isExamFocused } = useStudyProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [boardFilter, setBoardFilter] = useState('ALL');
  const [showExamDetails, setShowExamDetails] = useState(isExamFocused);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['question-logs', isAuthenticated],
    queryFn: () => listQuestionLogs(isAuthenticated),
  });

  const { data: summary } = useQuery({
    queryKey: ['question-summary', isAuthenticated],
    queryFn: () => fetchQuestionSummary(isAuthenticated),
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: {
      subjectId: subjects[0]?.id ?? 'subj-const',
      topicId: '',
      examBoard: 'CEBRASPE',
      format: 'MULTIPLE_CHOICE',
      totalQuestions: 20,
      correctCount: 16,
      wrongCount: 4,
      blankCount: 0,
      penaltyPerWrong: 0,
      durationMinutes: 25,
      notes: '',
    },
  });

  const selectedSubjectId = form.watch('subjectId');
  const formatVal = form.watch('format');
  const correctWatch = Number(form.watch('correctCount') ?? 0);
  const wrongWatch = Number(form.watch('wrongCount') ?? 0);
  const penaltyWatch = Number(form.watch('penaltyPerWrong') ?? 0);
  const previewNet = computeQuestionNetScore(correctWatch, wrongWatch, penaltyWatch);

  const selectedTopics =
    subjects.find((s) => s.id === selectedSubjectId)?.topics ?? [];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['question-logs'] });
    void queryClient.invalidateQueries({ queryKey: ['question-summary'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createQuestionLog>[1]) =>
      createQuestionLog(isAuthenticated, payload),
    onSuccess: () => {
      invalidate();
      form.reset({
        ...form.getValues(),
        notes: '',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteQuestionLog(isAuthenticated, id),
    onSuccess: invalidate,
  });

  const onSubmit = form.handleSubmit((raw) => {
    const parsed = createQuestionLogSchema.parse({
      ...questionFormSchema.parse(raw),
      topicId: raw.topicId || null,
      examBoard: raw.examBoard || null,
      notes: raw.notes || null,
    });
    createMutation.mutate(parsed);
  });

  const boards = Array.from(new Set(logs.map((l) => l.examBoard).filter(Boolean))) as string[];
  const filteredLogs =
    boardFilter === 'ALL'
      ? logs
      : logs.filter((l) => (l.examBoard ?? '') === boardFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {!embedded ? (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
              Resolução ativa · Questões e simulados
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sinapse-text-primary)] sm:text-3xl">
              Questões e simulados
            </h1>
          </div>
        ) : (
          <div>
            <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
              Questões e simulados
            </h2>
            <p className="text-xs text-zinc-400">
              Registre baterias e acompanhe sua taxa de acerto
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate('/app/desempenho?tab=mistakes')}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[var(--sinapse-text-primary)] hover:bg-white/10"
        >
          <Target className="h-4 w-4 text-[#B8A6FF]" />
          Abrir Caderno de Erros
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Questões resolvidas</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
            {summary?.totalQuestions ?? 0}
          </p>
          <p className="mt-1 text-xs text-zinc-400">{summary?.totalLogs ?? 0} baterias registradas</p>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Aproveitamento geral</p>
          <p className="mt-1 text-2xl font-semibold text-[#86EFAC]">
            {summary?.overallAccuracyPct ?? 0}%
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {summary?.totalCorrect ?? 0} acertos / {summary?.totalWrong ?? 0} erros
          </p>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Pontuação líquida total</p>
          <p className="mt-1 text-2xl font-semibold text-[#B8A6FF]">
            {summary?.totalNetScore ?? 0}
          </p>
          <p className="mt-1 text-xs text-zinc-400">Considerando penalização C/E configurada</p>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <p className="text-xs text-zinc-400">Bancas avaliadas</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--sinapse-text-primary)]">
            {summary?.byBoard.length ?? 0}
          </p>
          <p className="mt-1 truncate text-xs text-zinc-400">
            {summary?.byBoard.map((b) => `${b.examBoard} (${b.accuracyPct}%)`).join(' · ') || '—'}
          </p>
        </SurfaceCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <LiquidGlassSurface variant="control" className="p-6">
          <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
            Registrar bateria de questões
          </h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="text-xs font-medium text-zinc-300">Disciplina</label>
              <select
                {...form.register('subjectId')}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-zinc-300">Total</label>
                <input
                  type="number"
                  {...form.register('totalQuestions')}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#86EFAC]">Acertos</label>
                <input
                  type="number"
                  {...form.register('correctCount')}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-rose-300">Erros</label>
                <input
                  type="number"
                  {...form.register('wrongCount')}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            {form.formState.errors.totalQuestions ? (
              <p className="text-xs text-rose-400">
                {form.formState.errors.totalQuestions.message}
              </p>
            ) : null}

            <div className="rounded-xl border border-[#B8A6FF]/30 bg-[#B8A6FF]/10 px-3 py-2 text-xs text-[#B8A6FF]">
              Nota líquida prevista:{' '}
              <strong className="text-sm font-semibold">{previewNet}</strong>{' '}
              {formatVal === 'TRUE_FALSE' ? '(C/E penalizado)' : ''}
            </div>

            <button
              type="button"
              onClick={() => setShowExamDetails((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-300 hover:bg-white/[0.06]"
            >
              <span>Detalhes do simulado e banca (opcional)</span>
              {showExamDetails ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <div className={showExamDetails ? 'space-y-3.5' : 'hidden'}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-zinc-300">Assunto (opcional)</label>
                  <select
                    {...form.register('topicId')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  >
                    <option value="">Geral da disciplina</option>
                    {selectedTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Em branco</label>
                  <input
                    type="number"
                    {...form.register('blankCount')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-medium text-zinc-300">Banca</label>
                  <input
                    {...form.register('examBoard')}
                    placeholder="CEBRASPE, FGV..."
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Formato</label>
                  <select
                    {...form.register('format')}
                    onChange={(e) => {
                      const nextFmt = e.target.value as 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
                      form.setValue('format', nextFmt);
                      form.setValue('penaltyPerWrong', nextFmt === 'TRUE_FALSE' ? 1 : 0);
                    }}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  >
                    <option value="MULTIPLE_CHOICE">Múltipla Escolha</option>
                    <option value="TRUE_FALSE">Certo / Errado</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-300">Penalidade por erro</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="2"
                    {...form.register('penaltyPerWrong')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-zinc-300">Tempo (minutos)</label>
                  <input
                    type="number"
                    {...form.register('durationMinutes')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300">Observações</label>
                <textarea
                  rows={2}
                  {...form.register('notes')}
                  placeholder="Pegadinhas encontradas ou estratégia de tempo..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B8A6FF] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#c5b6ff]"
            >
              <Plus className="h-4 w-4" />
              Salvar registro de questões
            </button>
          </form>
        </LiquidGlassSurface>

        <SurfaceCard className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
              Histórico de baterias
            </h2>
            <select
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/25 px-3 py-1.5 text-xs text-[var(--sinapse-text-primary)]"
            >
              <option value="ALL">Todas as bancas</option>
              {boards.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : filteredLogs.length === 0 ? (
              <EmptyState
                compact
                variant={boardFilter !== 'ALL' ? 'search' : 'empty'}
                icon={<Target className="h-5 w-5" />}
                title={
                  boardFilter !== 'ALL'
                    ? 'Nenhuma bateria para esta banca'
                    : 'Nenhuma bateria de questões registrada'
                }
                description={
                  boardFilter !== 'ALL'
                    ? 'Selecione "Todas as bancas" para visualizar seu histórico completo.'
                    : 'Preencha disciplina, total, acertos e erros ao lado para começar a acompanhar sua evolução.'
                }
              />
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: log.subjectColor }}
                      />
                      <span className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                        {log.subjectName}
                      </span>
                      {log.examBoard ? <Badge tone="accent">{log.examBoard}</Badge> : null}
                      <Badge tone={log.accuracyPct >= 80 ? 'success' : 'neutral'}>
                        {log.accuracyPct}% ({log.correctCount}/{log.totalQuestions})
                      </Badge>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Líquido: <strong className="text-zinc-200">{log.netScore}</strong> · Erros:{' '}
                      {log.wrongCount} · Branco: {log.blankCount} ·{' '}
                      {new Date(log.solvedAt).toLocaleDateString('pt-BR')}
                    </p>
                    {log.notes ? <p className="text-xs text-zinc-300">{log.notes}</p> : null}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/app/caderno-erros?subjectId=${log.subjectId}&questionLogId=${log.id}`)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-zinc-300 hover:bg-white/10"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#B8A6FF]" />
                      Anotar erro
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(log.id)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-300"
                      aria-label="Remover registro de questões"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
