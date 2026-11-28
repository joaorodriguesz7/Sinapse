# 03 — Modelo Inicial do Banco de Dados (PostgreSQL + Prisma)

## 1. Visão Geral e Princípios

- **Motor:** PostgreSQL 16 (`America/Sao_Paulo` no container; persistência de timestamps em UTC via `TIMESTAMPTZ` e conversão/exibição pelo fuso configurado em `UserPreferences.timezone`).
- **ORM:** Prisma (`apps/api/prisma/schema.prisma`).
- **Isolamento de Dados:** todas as entidades pertencentes a um estudante possuem `userId` obrigatório com chave estrangeira em cascata (`onDelete: Cascade`) e índices compostos iniciados por `userId`.
- **Cálculo de Horas Líquidas:** `StudySession` persiste `startedAt`, `endedAt`, `pausedAt`, `totalPausedSeconds`, `pauseLog` (JSON estruturado de intervalos de pausa) e `netDurationSeconds`, garantindo recuperação exata mesmo após atualização de página ou queda de conexão.

---

## 2. Diagrama Entidade-Relacionamento

```mermaid
erDiagram
    User ||--|| UserPreferences : possui
    User ||--o{ RefreshToken : autentica
    User ||--o{ Exam : planeja
    User ||--o{ Subject : cadastra
    User ||--o{ StudySession : registra
    User ||--o{ StudyGoal : define
    User ||--o{ StudyCycle : organiza
    User ||--o{ CalendarEvent : agenda
    User ||--o{ QuestionLog : resolve
    User ||--o{ MistakeNote : anota
    User ||--o{ Review : revisa
    User ||--o{ Notification : recebe

    Subject ||--o{ Topic : contem
    Topic ||--o{ Topic : subtopicos
    Subject ||--o{ StudySession : vincula
    Topic ||--o{ StudySession : detalha
    Subject ||--o{ StudyGoal : foca
    StudyCycle ||--o{ StudyCycleItem : compoe
    Subject ||--o{ StudyCycleItem : participa
    Subject ||--o{ CalendarEvent : colore
    Topic ||--o{ CalendarEvent : agenda
    Subject ||--o{ QuestionLog : avalia
    Topic ||--o{ QuestionLog : segmenta
    Subject ||--o{ MistakeNote : categoriza
    Topic ||--o{ MistakeNote : aprofunda
    QuestionLog ||--o{ MistakeNote : origina
    Subject ||--o{ Review : gera
    Topic ||--o{ Review : programa
```

---

## 3. Catálogo de Entidades (15 Tabelas)

1. **`User`**: identidade principal (`id`, `email`, `name`, `passwordHash`, `avatarUrl`, `onboardingCompletedAt`).
2. **`UserPreferences`**: objetivo principal, tema (`DARK`/`LIGHT`), qualidade visual do Liquid Glass (`HIGH`/`LOW`), fuso horário (`America/Sao_Paulo`), intervalos padrão de revisão (`[1, 7, 15, 30, 60]`), disponibilidade semanal e preferências de Pomodoro.
3. **`RefreshToken`**: rotação segura de sessões com `tokenHash`, `familyId`, `expiresAt` e `revokedAt`.
4. **`Exam`**: provas e concursos-alvo com data, banca/instituição e contagem regressiva.
5. **`Subject`**: disciplinas com cor personalizada, ícone, prioridade (`1..5`), peso configurável e arquivamento lógico.
6. **`Topic`**: assuntos hierárquicos (`parentTopicId` autorreferenciado) para representar editais completos com status de conclusão.
7. **`StudySession`**: sessões cronometradas (tradicional, Pomodoro ou manual), tipo (`THEORY`, `QUESTIONS`, `REVIEW`, `MOCK_EXAM`), timestamps reais e duração líquida.
8. **`StudyGoal`**: metas diárias, semanais, mensais, por disciplina, por volume de questões, acurácia ou conclusão de tópicos.
9. **`StudyCycle`** & **`StudyCycleItem`**: ciclos de estudo ponderados com ponteiro persistido (`currentItemIndex`) para retomar exatamente de onde o estudante parou.
10. **`CalendarEvent`**: eventos agendados, recorrentes (`rrule`), blocos de revisão, provas e campo preparado para futura sincronização com Google Calendar.
11. **`QuestionLog`**: registro de resolução de questões (múltipla escolha ou certo/errado, penalidade configurável de simulados, banca, acertos, erros, em branco e tempo).
12. **`MistakeNote`**: caderno de erros vinculado opcionalmente a uma lista/simulado, com causa raiz e plano de correção.
13. **`Review`**: revisões espaçadas agendadas (`PENDING`, `COMPLETED`, `SKIPPED`) com prazo e avaliação de dificuldade.
14. **`Notification`**: lembretes de revisões, metas e eventos no calendário.
