# 04 — Roadmap Técnico do Sinapse

Este roadmap organiza o desenvolvimento incremental do **Sinapse** em cinco fases coesas, garantindo entregas utilizáveis, testáveis e arquiteturalmente limpas desde o primeiro marco.

---

## Fase 1 — Fundação *(Escopo atual — Implementada)*

- [x] Estruturação do monorepo (`apps/web`, `apps/api`, `packages/ui`, `packages/shared`, `packages/config`).
- [x] Documentação de análise visual, design tokens, arquitetura, modelo de dados e roadmap.
- [x] Design System com tema escuro (`#09090B`) e tema claro editorial, tipografia Geist/Inter e componentes **Liquid Glass** seletivos (`LiquidGlassFilterDefs`, `LiquidGlassSurface`, `MagneticButton`, `SurfaceCard`, `SinapseLogo`, `AnimatedCounter`, `ProgressRing`).
- [x] Layout responsivo com Sidebar recolhível em Liquid Glass (11 seções), barra inferior flutuante mobile e Command Palette (`Cmd+K` / `Ctrl+K`).
- [x] Landing Page editorial inspirada no Cosmos com prévia interativa do dashboard e Bento Grid de recursos.
- [x] Onboarding interativo em 5 etapas (objetivo, metas, disciplinas, data da prova e rotina/preferências) com validação Zod e geração de perfil inicial no workspace.
- [x] Dashboard Bento Grid completo com os 13 indicadores solicitados, filtros de período (`Hoje`, `7d`, `30d`, `90d`), identificação explícita de dados demonstrativos e botão de início rápido de sessão (com cronômetro funcional baseado em timestamps + pausas).
- [x] Configuração inicial do backend Fastify 5 + Swagger (`/docs`) + Docker Compose PostgreSQL + Schema Prisma completo (15 entidades) + testes unitários e de integração.

**Critérios de conclusão da Fase 1:**
1. `npm run db:validate` e `npm run db:generate` passam sem erros.
2. `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build` passam integralmente.
3. API responde `/health`, `/docs`, `/api/v1/meta`, `/api/v1/dashboard/demo` e `/api/v1/onboarding/preview`.

---

## Fase 2 — Funcionalidades Essenciais (Backend Conectado) *(Implementada)*

- [x] Fluxo completo de autenticação: cadastro, login, logout, `/auth/me`, rotação de refresh tokens com detecção de reuso (`familyId`) via cookies `HttpOnly`, Argon2id e isolamento por usuário.
- [x] Migration SQL inicial gerada em `apps/api/prisma/migrations/20261128000000_init/migration.sql` e repositórios Prisma completos.
- [x] Persistência do Onboarding diretamente nas tabelas `UserPreferences`, `Exam`, `Subject` e `StudyGoal` (`POST /api/v1/onboarding/complete`).
- [x] CRUD completo de Disciplinas e Assuntos hierárquicos + importação de editais em CSV (`POST /api/v1/subjects/import-csv`).
- [x] Cronômetro completo de Sessões de Estudo (Tradicional, Pomodoro personalizável, Modo Foco Tela Cheia, recuperação após reload, registro manual e histórico).
- [x] Módulo de Metas conectado ao PostgreSQL com cálculo dinâmico de progresso e Dashboard conectado via `GET /api/v1/dashboard`.

---

## Fase 3 — Planejamento Inteligente *(Implementada)*

- [x] Calendário inteligente com **FullCalendar** (Mensal, Semanal, Diária, Agenda), drag-and-drop, redimensionamento, detecção de conflitos, eventos recorrentes e modais em Liquid Glass.
- [x] Planejador de Ciclo de Estudos ponderado com persistência do ponto de parada.
- [x] Sistema automatizado de Revisões Espaçadas (`24h`, `7d`, `15d`, `30d`, `60d` e intervalos customizados).
- [x] Comparativo Planejado × Realizado, reagendamento de atrasadas e contrato OAuth (`GoogleCalendarSyncPort`).

---

## Fase 4 — Questões, Caderno de Erros e Analytics Avançado *(Implementada)*

- [x] Registro completo de resolução de questões (múltipla escolha, certo/errado e critérios de penalização de banca).
- [x] Caderno de erros vinculado a disciplinas, assuntos e baterias de questões.
- [x] Página exclusiva de Desempenho com todos os gráficos avançados (Área, Barras, Rosca, Heatmap estilo GitHub, Radar, Linha de acertos e metas cumpridas).
- [x] Exportação estruturada dos dados do usuário (`JSON` e `CSV`).

---

## Fase 5 — Produção, Qualidade Avançada e Expansão

- [ ] Suíte End-to-End completa com **Playwright** cobrindo fluxos críticos (auth, cronômetro, calendário, revisões).
- [ ] Auditoria de segurança, acessibilidade WCAG AA e performance (Core Web Vitals).
- [ ] Pipeline CI/CD completo com deploy do frontend na Vercel e backend + PostgreSQL em ambiente gerenciado.
- [ ] Implementação opcional da camada de Assistente de Estudos via `StudyAssistantPort`.
