import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createMistakeNoteSchema } from '@sinapse/shared';
import { CheckCircle2, FileWarning, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Badge, EmptyState, LiquidGlassSurface, Skeleton, SurfaceCard } from '@sinapse/ui';
import { useAuth } from '@/contexts/AuthContext';
import {
  createMistakeNote,
  deleteMistakeNote,
  listMistakeNotes,
  updateMistakeNote,
} from '@/services/mistakes.service';
import { listSubjects } from '@/services/subjects.service';

const mistakeFormSchema = z.object({
  subjectId: z.string().min(1, 'Selecione uma disciplina'),
  topicId: z.string().optional(),
  title: z.string().min(2, 'Informe o título do ponto fraco').max(140),
  errorReason: z.string().min(3, 'Descreva o motivo do erro').max(2000),
  correction: z.string().min(3, 'Descreva a correção correta').max(2000),
});

type MistakeFormValues = z.input<typeof mistakeFormSchema>;

export function MistakesPage({ embedded = false }: { embedded?: boolean }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');

  const initialSubject = searchParams.get('subjectId') ?? '';
  const linkedQuestionLogId = searchParams.get('questionLogId') ?? null;

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['mistake-notes', isAuthenticated],
    queryFn: () => listMistakeNotes(isAuthenticated),
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', isAuthenticated],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const form = useForm<MistakeFormValues>({
    resolver: zodResolver(mistakeFormSchema),
    defaultValues: {
      subjectId: initialSubject || subjects[0]?.id || 'subj-const',
      topicId: '',
      title: '',
      errorReason: '',
      correction: '',
    },
  });

  const selectedSubjectId = form.watch('subjectId');
  const topics = subjects.find((s) => s.id === selectedSubjectId)?.topics ?? [];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['mistake-notes'] });
    void queryClient.invalidateQueries({ queryKey: ['analytics'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createMistakeNote>[1]) =>
      createMistakeNote(isAuthenticated, payload),
    onSuccess: () => {
      invalidate();
      form.reset({
        ...form.getValues(),
        title: '',
        errorReason: '',
        correction: '',
      });
    },
  });

  const toggleResolvedMutation = useMutation({
    mutationFn: (args: { id: string; isResolved: boolean }) =>
      updateMistakeNote(isAuthenticated, args.id, { isResolved: args.isResolved }),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMistakeNote(isAuthenticated, id),
    onSuccess: invalidate,
  });

  const onSubmit = form.handleSubmit((raw) => {
    const parsed = createMistakeNoteSchema.parse({
      ...mistakeFormSchema.parse(raw),
      topicId: raw.topicId || null,
      questionLogId: linkedQuestionLogId,
    });
    createMutation.mutate(parsed);
  });

  const filtered = useMemo(() => {
    if (filterStatus === 'OPEN') return notes.filter((n) => !n.isResolved);
    if (filterStatus === 'RESOLVED') return notes.filter((n) => n.isResolved);
    return notes;
  }, [filterStatus, notes]);

  const resolvedPct =
    notes.length > 0
      ? Math.round((notes.filter((n) => n.isResolved).length / notes.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {!embedded ? (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
              Diagnóstico ativo de lacunas
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sinapse-text-primary)] sm:text-3xl">
              Caderno de erros
            </h1>
          </div>
        ) : (
          <div>
            <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
              Caderno de erros
            </h2>
            <p className="text-xs text-zinc-400">
              Converta cada erro em regra clara para não errar novamente
            </p>
          </div>
        )}
        <Badge tone="success">{resolvedPct}% de erros superados</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <LiquidGlassSurface variant="control" className="p-6">
          <h2 className="text-base font-semibold text-[var(--sinapse-text-primary)]">
            Registrar novo erro
          </h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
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
              <div>
                <label className="text-xs font-medium text-zinc-300">Assunto</label>
                <select
                  {...form.register('topicId')}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                >
                  <option value="">Geral</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-300">Resumo da falha</label>
              <input
                {...form.register('title')}
                placeholder="Ex.: Exceção ao princípio da anterioridade nonagesimal"
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2 text-sm text-white"
              />
              {form.formState.errors.title ? (
                <p className="mt-1 text-xs text-rose-400">{form.formState.errors.title.message}</p>
              ) : null}
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-300">Por que errei?</label>
              <textarea
                rows={2}
                {...form.register('errorReason')}
                placeholder="Falta de atenção na exceção, regra confusa ou interpretação..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#86EFAC]">Regra correta / Correção</label>
              <textarea
                rows={3}
                {...form.register('correction')}
                placeholder="Escreva exatamente a regra correta para revisar depois..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B8A6FF] px-4 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#c5b6ff]"
            >
              <Plus className="h-4 w-4" />
              Salvar no caderno de erros
            </button>
          </form>
        </LiquidGlassSurface>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['ALL', `Todos (${notes.length})`],
                ['OPEN', `Em aberto (${notes.filter((n) => !n.isResolved).length})`],
                ['RESOLVED', `Dominados (${notes.filter((n) => n.isResolved).length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterStatus(key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                  filterStatus === key
                    ? 'bg-[#B8A6FF] text-[#09090B]'
                    : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              compact
              variant={filterStatus !== 'ALL' ? 'search' : 'empty'}
              icon={<FileWarning className="h-5 w-5" />}
              title={
                filterStatus !== 'ALL'
                  ? 'Nenhuma anotação neste filtro'
                  : 'Seu caderno de erros está vazio'
              }
              description={
                filterStatus !== 'ALL'
                  ? 'Altere o filtro acima para visualizar outros registros.'
                  : 'Anote o motivo de um erro e a regra correta ao lado para nunca mais cair na mesma pegadinha.'
              }
            />
          ) : (
            filtered.map((note) => (
              <SurfaceCard key={note.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: note.subjectColor }}
                      />
                      <span className="text-xs font-medium text-zinc-300">
                        {note.subjectName}
                      </span>
                      {note.topicTitle ? (
                        <span className="text-xs text-zinc-500">· {note.topicTitle}</span>
                      ) : null}
                      <Badge tone={note.isResolved ? 'success' : 'warning'}>
                        {note.isResolved ? 'Superado' : 'Ponto de atenção'}
                      </Badge>
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--sinapse-text-primary)]">
                      {note.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        toggleResolvedMutation.mutate({
                          id: note.id,
                          isResolved: !note.isResolved,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-white/10"
                    >
                      {note.isResolved ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
                          Reabrir
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#86EFAC]" />
                          Marcar dominado
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(note.id)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-300"
                      aria-label="Excluir erro"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-rose-300">
                      Causa raiz
                    </p>
                    <p className="mt-1 text-xs text-zinc-300">{note.errorReason}</p>
                  </div>
                  <div className="rounded-xl border border-[#86EFAC]/20 bg-[#86EFAC]/5 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#86EFAC]">
                      Correção consolidada
                    </p>
                    <p className="mt-1 text-xs text-zinc-200">{note.correction}</p>
                  </div>
                </div>
              </SurfaceCard>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
