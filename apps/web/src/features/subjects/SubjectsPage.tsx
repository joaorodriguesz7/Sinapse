import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createSubjectInputSchema,
  SUBJECT_COLOR_PALETTE,
  SUBJECT_ICON_OPTIONS,
  type SubjectSummary,
  type TopicItem,
} from '@sinapse/shared';
import type { z } from 'zod';
import { EmptyState, LiquidGlassSurface, MagneticButton, Skeleton, SurfaceCard } from '@sinapse/ui';
import { PageTransition } from '@/components/PageTransition';
import { useAuth } from '@/contexts/AuthContext';
import { useStudyProfile } from '@/hooks/useStudyProfile';
import {
  createSubject,
  createTopic,
  deleteSubject,
  deleteTopic,
  importSubjectsCsv,
  listSubjects,
  updateSubject,
  updateTopic,
} from '@/services/subjects.service';

const SAMPLE_CSV = `disciplina,assunto,subassunto,cor,peso,prioridade
Direito Tributário,Sistema Tributário Nacional,Princípios Constitucionais Tributários,#C4B5FD,2,5
Direito Tributário,Sistema Tributário Nacional,Imunidades Tributárias,#C4B5FD,2,5
Direito Tributário,Crédito Tributário,Lançamento e Suspensão,#C4B5FD,2,5
Tecnologia & Dados,Banco de Dados,Normalização e Índices B-Tree,#5EEAD4,1.5,4`;

export function SubjectsPage() {
  const { isAuthenticated } = useAuth();
  const { contentLabel } = useStudyProfile();
  const queryClient = useQueryClient();

  const [expandedSubjectIds, setExpandedSubjectIds] = useState<string[]>(['subj-const']);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [showAdvancedFields, setShowAdvancedFields] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectSummary | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);
  const [newTopicTitleBySubject, setNewTopicTitleBySubject] = useState<Record<string, string>>({});
  const [parentTopicSelection, setParentTopicSelection] = useState<Record<string, string | null>>({});

  const {
    data: subjects = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['subjects', isAuthenticated ? 'live' : 'demo'],
    queryFn: () => listSubjects(isAuthenticated),
  });

  const invalidateSubjects = async () => {
    await queryClient.invalidateQueries({ queryKey: ['subjects'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    await queryClient.invalidateQueries({ queryKey: ['goals'] });
  };

  type SubjectFormInput = z.input<typeof createSubjectInputSchema>;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SubjectFormInput>({
    resolver: zodResolver(createSubjectInputSchema),
    defaultValues: {
      name: '',
      color: SUBJECT_COLOR_PALETTE[0],
      icon: 'book',
      priority: 3,
      weight: 1.5,
    },
  });

  const selectedColor = watch('color') ?? SUBJECT_COLOR_PALETTE[0];

  const openCreateModal = () => {
    setEditingSubject(null);
    setShowAdvancedFields(false);
    reset({
      name: '',
      color: SUBJECT_COLOR_PALETTE[subjects.length % SUBJECT_COLOR_PALETTE.length],
      icon: 'book',
      priority: 3,
      weight: 1.5,
    });
    setSubjectModalOpen(true);
  };

  const openEditModal = (subj: SubjectSummary) => {
    setEditingSubject(subj);
    setShowAdvancedFields(true);
    reset({
      name: subj.name,
      color: subj.color,
      icon: subj.icon,
      priority: subj.priority,
      weight: subj.weight,
    });
    setSubjectModalOpen(true);
  };

  const onSubmitSubject = async (values: SubjectFormInput) => {
    const parsed = createSubjectInputSchema.parse(values);
    if (editingSubject) {
      await updateSubject(isAuthenticated, editingSubject.id, parsed);
    } else {
      const created = await createSubject(isAuthenticated, parsed);
      setExpandedSubjectIds((prev) => [...prev, created.id]);
    }
    setSubjectModalOpen(false);
    await invalidateSubjects();
  };

  const deleteSubjectMutation = useMutation({
    mutationFn: (id: string) => deleteSubject(isAuthenticated, id),
    onSuccess: invalidateSubjects,
  });

  const createTopicMutation = useMutation({
    mutationFn: ({
      subjectId,
      title,
      parentTopicId,
    }: {
      subjectId: string;
      title: string;
      parentTopicId: string | null;
    }) => createTopic(isAuthenticated, subjectId, { title, parentTopicId }),
    onSuccess: async (_data, vars) => {
      setNewTopicTitleBySubject((prev) => ({ ...prev, [vars.subjectId]: '' }));
      setParentTopicSelection((prev) => ({ ...prev, [vars.subjectId]: null }));
      await invalidateSubjects();
    },
  });

  const toggleTopicMutation = useMutation({
    mutationFn: ({ topicId, isCompleted }: { topicId: string; isCompleted: boolean }) =>
      updateTopic(isAuthenticated, topicId, { isCompleted }),
    onSuccess: invalidateSubjects,
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (topicId: string) => deleteTopic(isAuthenticated, topicId),
    onSuccess: invalidateSubjects,
  });

  const csvImportMutation = useMutation({
    mutationFn: (raw: string) => importSubjectsCsv(isAuthenticated, raw),
    onSuccess: async (res) => {
      setCsvFeedback(
        `${res.subjectsCreated} disciplina(s) criada(s), ${res.subjectsReused} reaproveitada(s) e ${res.topicsCreated} assunto(s) adicionado(s).`,
      );
      await invalidateSubjects();
    },
  });

  const toggleExpand = (id: string) => {
    setExpandedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCsvFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const totalHours = subjects.reduce((acc, s) => acc + s.netHours, 0);
  const avgCompletion =
    subjects.length > 0
      ? Math.round(subjects.reduce((acc, s) => acc + s.completionPercent, 0) / subjects.length)
      : 0;

  return (
    <PageTransition>
      <div className="space-y-5">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--sinapse-text-secondary)]">
              {contentLabel} &amp; Organização
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Disciplinas e Assuntos
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <MagneticButton
              size="sm"
              variant="subtle"
              onClick={() => {
                setCsvFeedback(null);
                setCsvModalOpen(true);
              }}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
              Importar CSV
            </MagneticButton>
            <MagneticButton size="sm" variant="primary" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              Nova disciplina
            </MagneticButton>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-3">
          <SurfaceCard padding="md">
            <p className="text-xs text-[var(--sinapse-text-secondary)]">Disciplinas ativas</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums">
              {subjects.length}
            </p>
          </SurfaceCard>
          <SurfaceCard padding="md">
            <p className="text-xs text-[var(--sinapse-text-secondary)]">
              Conclusão média ({contentLabel.toLowerCase()})
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-success)]">
              {avgCompletion}%
            </p>
          </SurfaceCard>
          <SurfaceCard padding="md">
            <p className="text-xs text-[var(--sinapse-text-secondary)]">Horas acumuladas</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--sinapse-accent)]">
              {totalHours.toFixed(1).replace('.', ',')}h
            </p>
          </SurfaceCard>
        </div>

        {/* Lista de Disciplinas e Árvore de Assuntos */}
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            variant="error"
            icon={<AlertTriangle className="h-5 w-5" />}
            title="Erro ao carregar disciplinas"
            description="Não foi possível buscar suas disciplinas no momento."
            action={
              <MagneticButton size="sm" variant="subtle" onClick={() => void refetch()}>
                Tentar novamente
              </MagneticButton>
            }
          />
        ) : subjects.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="Nenhuma disciplina cadastrada ainda"
            description="Adicione sua primeira disciplina pelo nome ou importe sua grade via CSV."
            action={
              <MagneticButton size="sm" variant="primary" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Cadastrar disciplina
              </MagneticButton>
            }
          />
        ) : (
          <div className="space-y-3">
            {subjects.map((subj) => {
              const expanded = expandedSubjectIds.includes(subj.id);
              const rootTopics = subj.topics.filter((t) => !t.parentTopicId);
              const subTopicsByParent = new Map<string, TopicItem[]>();
              for (const t of subj.topics) {
                if (t.parentTopicId) {
                  const arr = subTopicsByParent.get(t.parentTopicId) ?? [];
                  arr.push(t);
                  subTopicsByParent.set(t.parentTopicId, arr);
                }
              }

              return (
                <SurfaceCard key={subj.id} elevated padding="md" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => toggleExpand(subj.id)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--sinapse-text-secondary)]" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--sinapse-text-secondary)]" />
                      )}
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full"
                        style={{ backgroundColor: subj.color }}
                      />
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold">{subj.name}</h2>
                        <p className="mt-0.5 text-xs text-[var(--sinapse-text-secondary)]">
                          {subj.netHours.toFixed(1)}h líquidas · {subj.completedTopicsCount}/
                          {subj.topicsCount} assuntos
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-3">
                      <div className="hidden w-32 sm:block">
                        <div className="mb-1 flex justify-between text-[11px] font-mono">
                          <span className="text-[var(--sinapse-text-secondary)]">{contentLabel}</span>
                          <span>{subj.completionPercent}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sinapse-bg-canvas)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${subj.completionPercent}%`,
                              backgroundColor: subj.color,
                            }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditModal(subj)}
                        aria-label={`Editar ${subj.name}`}
                        className="cursor-pointer rounded-lg p-1.5 text-[var(--sinapse-text-secondary)] hover:bg-[var(--sinapse-accent-soft)] hover:text-[var(--sinapse-text-primary)]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSubjectMutation.mutate(subj.id)}
                        aria-label={`Excluir ${subj.name}`}
                        className="cursor-pointer rounded-lg p-1.5 text-[var(--sinapse-text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Árvore Hierárquica de Assuntos */}
                  <AnimatePresence initial={false}>
                    {expanded ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden border-t border-[var(--sinapse-border)] pt-4"
                      >
                        <div className="space-y-2">
                          {rootTopics.length === 0 ? (
                            <p className="text-xs text-[var(--sinapse-text-muted)]">
                              Nenhum assunto cadastrado nesta disciplina.
                            </p>
                          ) : (
                            rootTopics.map((topic) => {
                              const children = subTopicsByParent.get(topic.id) ?? [];
                              return (
                                <div key={topic.id} className="space-y-1.5">
                                  <TopicRow
                                    topic={topic}
                                    onToggle={(done) =>
                                      toggleTopicMutation.mutate({
                                        topicId: topic.id,
                                        isCompleted: done,
                                      })
                                    }
                                    onDelete={() => deleteTopicMutation.mutate(topic.id)}
                                  />
                                  {children.map((sub) => (
                                    <div key={sub.id} className="pl-6">
                                      <TopicRow
                                        topic={sub}
                                        isChild
                                        onToggle={(done) =>
                                          toggleTopicMutation.mutate({
                                            topicId: sub.id,
                                            isCompleted: done,
                                          })
                                        }
                                        onDelete={() => deleteTopicMutation.mutate(sub.id)}
                                      />
                                    </div>
                                  ))}
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Adicionar novo assunto / subassunto */}
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <input
                            value={newTopicTitleBySubject[subj.id] ?? ''}
                            onChange={(e) =>
                              setNewTopicTitleBySubject((prev) => ({
                                ...prev,
                                [subj.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              const val = (newTopicTitleBySubject[subj.id] ?? '').trim();
                              if (e.key === 'Enter' && val.length >= 2) {
                                e.preventDefault();
                                createTopicMutation.mutate({
                                  subjectId: subj.id,
                                  title: val,
                                  parentTopicId: parentTopicSelection[subj.id] ?? null,
                                });
                              }
                            }}
                            placeholder="Adicionar assunto ao edital..."
                            className="min-w-[200px] flex-1 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-xs text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                          />

                          {rootTopics.length > 0 ? (
                            <select
                              value={parentTopicSelection[subj.id] ?? ''}
                              onChange={(e) =>
                                setParentTopicSelection((prev) => ({
                                  ...prev,
                                  [subj.id]: e.target.value || null,
                                }))
                              }
                              className="rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-2.5 py-2 text-xs text-[var(--sinapse-text-secondary)]"
                            >
                              <option value="">Assunto principal</option>
                              {rootTopics.map((rt) => (
                                <option key={rt.id} value={rt.id}>
                                  Subassunto de: {rt.title.slice(0, 28)}
                                </option>
                              ))}
                            </select>
                          ) : null}

                          <MagneticButton
                            size="sm"
                            variant="subtle"
                            onClick={() => {
                              const val = (newTopicTitleBySubject[subj.id] ?? '').trim();
                              if (val.length < 2) return;
                              createTopicMutation.mutate({
                                subjectId: subj.id,
                                title: val,
                                parentTopicId: parentTopicSelection[subj.id] ?? null,
                              });
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Adicionar
                          </MagneticButton>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </SurfaceCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Liquid Glass: Criar / Editar Disciplina */}
      <AnimatePresence>
        {subjectModalOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm"
            onClick={() => setSubjectModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <LiquidGlassSurface variant="modal" className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">
                    {editingSubject ? 'Editar disciplina' : 'Nova disciplina'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSubjectModalOpen(false)}
                    className="rounded-full p-1 text-[var(--sinapse-text-secondary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={(e) => void handleSubmit(onSubmitSubject)(e)} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                      Nome da disciplina
                    </label>
                    <input
                      {...register('name')}
                      placeholder="Ex.: Direito Penal"
                      className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                    />
                    {errors.name ? (
                      <p className="mt-1 text-xs text-rose-400">{errors.name.message}</p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAdvancedFields((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--sinapse-accent)] hover:underline"
                  >
                    {showAdvancedFields ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Personalizar cor, peso e prioridade (opcional)
                  </button>

                  {showAdvancedFields ? (
                    <div className="space-y-4 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/50 p-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                            Prioridade (1 a 5)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={5}
                            {...register('priority', { valueAsNumber: true })}
                            className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                            Peso no ciclo
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min={0.5}
                            max={5}
                            {...register('weight', { valueAsNumber: true })}
                            className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs text-[var(--sinapse-text-secondary)]">
                          Ícone
                        </label>
                        <select
                          {...register('icon')}
                          className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] px-3 py-2 text-sm text-[var(--sinapse-text-primary)]"
                        >
                          {SUBJECT_ICON_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs text-[var(--sinapse-text-secondary)]">
                          Cor identificadora
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {SUBJECT_COLOR_PALETTE.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setValue('color', hex)}
                              className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform ${
                                selectedColor === hex ? 'scale-110 border-white' : 'border-transparent'
                              }`}
                              style={{ backgroundColor: hex }}
                              aria-label={`Cor ${hex}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex justify-end gap-2 pt-2">
                    <MagneticButton
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSubjectModalOpen(false)}
                    >
                      Cancelar
                    </MagneticButton>
                    <MagneticButton type="submit" variant="primary" size="sm" disabled={isSubmitting}>
                      {editingSubject ? 'Salvar alterações' : 'Criar disciplina'}
                    </MagneticButton>
                  </div>
                </form>
              </LiquidGlassSurface>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Modal Liquid Glass: Importação CSV */}
      <AnimatePresence>
        {csvModalOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm"
            onClick={() => setCsvModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <LiquidGlassSurface variant="modal" className="p-6">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">Importar edital por CSV</h2>
                    <p className="text-xs text-[var(--sinapse-text-secondary)]">
                      Colunas: <code className="font-mono">disciplina,assunto,subassunto,cor,peso,prioridade</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCsvModalOpen(false)}
                    className="rounded-full p-1 text-[var(--sinapse-text-secondary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--sinapse-border-strong)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--sinapse-accent-soft)]">
                    <Upload className="h-3.5 w-3.5 text-[var(--sinapse-accent)]" />
                    Enviar arquivo .csv
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setCsvText(SAMPLE_CSV)}
                    className="cursor-pointer rounded-full border border-[var(--sinapse-border)] px-3 py-1.5 text-xs text-[var(--sinapse-accent)] hover:bg-[var(--sinapse-accent-soft)]"
                  >
                    Carregar exemplo de edital
                  </button>
                </div>

                <textarea
                  rows={7}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={SAMPLE_CSV}
                  className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] p-3 font-mono text-xs text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                />

                {csvFeedback ? (
                  <div className="mt-3 rounded-xl border border-[var(--sinapse-success)]/30 bg-[var(--sinapse-success-soft)] px-3.5 py-2.5 text-xs text-[var(--sinapse-success)]">
                    {csvFeedback}
                  </div>
                ) : null}

                <div className="mt-4 flex justify-end gap-2">
                  <MagneticButton
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setCsvModalOpen(false)}
                  >
                    Fechar
                  </MagneticButton>
                  <MagneticButton
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={csvText.trim().length < 3 || csvImportMutation.isPending}
                    onClick={() => csvImportMutation.mutate(csvText)}
                  >
                    {csvImportMutation.isPending ? 'Importando...' : 'Importar disciplinas'}
                  </MagneticButton>
                </div>
              </LiquidGlassSurface>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </PageTransition>
  );
}

function TopicRow({
  topic,
  isChild = false,
  onToggle,
  onDelete,
}: {
  topic: TopicItem;
  isChild?: boolean;
  onToggle: (next: boolean) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)]/70 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => onToggle(!topic.isCompleted)}
          aria-label={`Marcar ${topic.title}`}
          className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
            topic.isCompleted
              ? 'border-[var(--sinapse-success)] bg-[var(--sinapse-success)] text-[#09090B]'
              : 'border-[var(--sinapse-border-strong)]'
          }`}
        >
          {topic.isCompleted ? <Check className="h-3 w-3 stroke-[2.5]" /> : null}
        </button>
        <span
          className={`truncate text-xs ${
            topic.isCompleted
              ? 'line-through text-[var(--sinapse-text-muted)]'
              : isChild
                ? 'text-[var(--sinapse-text-secondary)]'
                : 'font-medium text-[var(--sinapse-text-primary)]'
          }`}
        >
          {topic.title}
        </span>
      </div>

      <button
        type="button"
        onClick={onDelete}
        aria-label={`Remover assunto ${topic.title}`}
        className="cursor-pointer rounded p-1 text-[var(--sinapse-text-muted)] hover:text-rose-400"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
