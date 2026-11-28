# Sinapse — Refinamento de UX, Redução de Carga Cognitiva & Arquitetura Vercel + Neon

**Slogan oficial:** `Domine sua rotina, supere seus limites.`

---

## 1. Diagnóstico da Auditoria

A identidade visual do Sinapse (Liquid Glass, paleta `#09090B` / `#B8A6FF` / `#86EFAC`, tipografia, animações suaves e gráficos Recharts/FullCalendar) foi integralmente preservada. Os problemas identificados concentravam-se exclusivamente em **arquitetura de informação**, **excesso de decisões simultâneas** e **vocabulário técnico exposto na interface**:

1. **Sidebar sobrecarregada (11 destinos simultâneos):** Dashboard, Sessões, Disciplinas, Metas, Calendário, Ciclo, Revisões, Questões, Caderno de Erros, Desempenho e Configurações competiam pela atenção no mesmo nível hierárquico.
2. **Métricas secundárias no Dashboard principal:** Taxa de acertos global, horas do mês, melhor/pior dia, grid completo de disciplinas e ações duplicadas disputavam a primeira dobra com o planejamento diário.
3. **Formulários longos desde o primeiro clique:** Criação de disciplina, evento no calendário, bateria de questões e início de sessão exigiam muitos campos secundários visíveis simultaneamente.
4. **Jargão técnico de engenharia na UI:** Rótulos como `Bento Workspace`, `Precision Analytics`, `timestamps reais`, `America/Sao_Paulo`, `externalEventId/ETag`, `VITE_API_URL`, `Swagger/OpenAPI` e `JWT + Argon2id` apareciam diretamente para o estudante.
5. **Banco dependente de Docker local no fluxo principal:** Necessidade de execução nativa serverless em **Vercel + Neon PostgreSQL** com connection pooling (`DATABASE_URL`) e conexão direta para migrações (`DATABASE_URL_UNPOOLED`).

---

## 2. Matriz de Decisões (MANTER / SIMPLIFICAR / UNIFICAR / OCULTAR / ADIAR / REMOVER)

| Decisão | Alvo | Ação aplicada e justificativa |
|---|---|---|
| **MANTER** | Identidade visual, logotipo 3D em vidro líquido, tokens `@sinapse/ui`, Landing Page, temas claro/escuro e gráficos | Linguagem estética aprovada e diferenciada; refinamento focado apenas em organização e usabilidade. |
| **SIMPLIFICAR** | Sidebar principal (`AppShell.tsx`) | Reduzida de 11 itens para **5 hubs claros**: `Início`, `Planejamento`, `Disciplinas`, `Revisões` e `Desempenho`, além de um CTA único **Iniciar estudo**. |
| **UNIFICAR** | `PlanningHubPage` (`/app/planejamento`) | Centraliza **Calendário**, **Ciclo de estudos** e **Metas** em abas Liquid Glass (`?tab=calendar\|cycle\|goals`), mantendo rotas antigas compatíveis. |
| **UNIFICAR** | `PerformanceHubPage` (`/app/desempenho`) | Centraliza **Visão geral (Analytics)**, **Questões**, **Caderno de erros** e **Histórico de sessões** (`?tab=overview\|questions\|mistakes\|history`). |
| **OCULTAR** | Menu do Perfil + Configurações | `Configurações`, `Cronômetro completo`, `Ajustar objetivo e metas` e controle de conta foram movidos para um menu contextual no avatar/perfil do usuário. |
| **SIMPLIFICAR** | Dashboard Principal (`DashboardPage.tsx`) | Bento Grid reorganizado para responder à primeira vista: *Quanto estudei hoje*, *Progresso da meta diária*, *Iniciar sessão rápida*, *Planejamento do dia* e *Progresso semanal*, com *Próximas revisões* e *Contagem regressiva* contextual. |
| **OCULTAR (Progressive Disclosure)** | Formulários e detalhes secundários | Campos opcionais em *QuickSession*, *StudySessionsPage*, *CalendarPage*, *QuestionsPage*, *SubjectsPage* e *ReviewsPage* ficam recolhidos sob toggles contextuais (e adaptados ao perfil do estudante via `useStudyProfile`). |
| **REMOVER** | Redundâncias e termos técnicos | Removido gráfico Donut duplicado em `AnalyticsPage` (já coberto pelo gráfico de barras por disciplina), removido card técnico de sync no Calendário e removidos termos de infraestrutura da UI e Landing Page. |
| **ADIAR** | OAuth2 real com Google Calendar | Mantido no roadmap futuro para não introduzir complexidade prematura nesta entrega. |

---

## 3. Arquitetura Serverless: Vercel + Neon PostgreSQL

A aplicação foi estruturada para rodar integralmente na Vercel sem dependência obrigatória de Docker para produção:

1. **Entrypoint Serverless (`api/index.ts`) + `vercel.json`:**
   - As rotas `/api/*`, `/health` e `/docs` são roteadas para `api/index.ts`, que inicializa e reutiliza a instância compilada do Fastify (`apps/api/dist/app.js`).
   - Assets estáticos e o fallback SPA excluem `/api/`, `/assets/` e arquivos com extensão (`.png`, `.ico`, `.svg`), preservando o carregamento imediato da logo e favicons.
2. **Prisma + Neon (`apps/api/prisma/schema.prisma` & `src/lib/prisma.ts`):**
   - Adicionado `directUrl = env("DATABASE_URL_UNPOOLED")` para execução de migrações com Neon sem interferência do pooler.
   - `binaryTargets = ["native", "rhel-openssl-3.0.x"]` garantindo compatibilidade no runtime Serverless Linux da Vercel.
   - Cache de `PrismaClient` em `globalThis` evitando exaustão de conexões em invocações quentes.
3. **Variáveis de Ambiente e Migração em Produção:**
   - Segredos `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` e `CORS_ORIGIN` provisionados no projeto Vercel.
   - Ao conectar a integração **Neon** ao projeto `sinapse` no painel da Vercel (`Storage / Integrations`), `DATABASE_URL` e `DATABASE_URL_UNPOOLED` são injetadas automaticamente; em seguida, execute:
     ```bash
     npm run db:migrate:deploy -w @sinapse/api
     ```
