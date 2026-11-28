# 02 — Arquitetura do Sistema

## 1. Visão Geral do Monorepo

O projeto **Sinapse** adota um monorepo gerenciado via **npm workspaces**, separando aplicações executáveis (`apps/`) de pacotes reutilizáveis (`packages/`):

```text
sinapse/
├── apps/
│   ├── web/        # Frontend SPA (React 19, Vite, Tailwind v4, Motion, GSAP, Recharts)
│   └── api/        # Backend REST (Fastify 5, TypeScript, Prisma ORM, PostgreSQL, Zod, Swagger)
├── packages/
│   ├── ui/         # Design System, Liquid Glass e componentes visuais reutilizáveis
│   ├── shared/     # Contratos Zod, tipos TypeScript, constantes e regras puras compartilhadas
│   └── config/     # Presets compartilhados de TypeScript (base, node, react)
├── docs/           # Documentação arquitetural, visual, de dados e roadmap
├── .github/        # Workflows CI/CD
├── docker-compose.yml
└── .env.example
```

---

## 2. Fluxo Full-Stack e Comunicação

```mermaid
flowchart LR
    U[Navegador / Usuário] --> W[apps/web - React + Vite]
    W --> UI[packages/ui - Liquid Glass & Bento]
    W --> SH[packages/shared - Zod & Domain Helpers]
    W -->|TanStack Query + JSON/HTTP| A[apps/api - Fastify 5]
    A --> SH
    A -->|Prisma Client| DB[(PostgreSQL 16)]
```

### Estratégia de Integração Progressiva (Fase 1 → Fase 2)
- Na **Fase 1**, os indicadores do Dashboard consomem o endpoint real `GET /api/v1/dashboard/demo` da API Fastify e o Onboarding valida as escolhas em `POST /api/v1/onboarding/preview`.
- Caso o frontend seja executado isoladamente (sem o servidor da API rodando), o `dashboardService` realiza fallback automático para o motor demonstrativo local (`apps/web/src/services/demo-data.ts`), sinalizando explicitamente ao usuário a origem dos dados (`Modo demonstração`).
- Na **Fase 2**, a substituição para dados persistidos no PostgreSQL ocorrerá apenas trocando os handlers dos services autenticados, mantendo os mesmos contratos `@sinapse/shared` e os mesmos hooks do TanStack Query.

---

## 3. Arquitetura Modular do Backend (`apps/api`)

Cada módulo segue separação estrita de responsabilidades:

1. **Routes (`src/routes/`)**: registro de endpoints, prefixos `/api/v1`, schemas OpenAPI/Zod via `fastify-type-provider-zod`.
2. **Controllers (`src/controllers/`)**: extração tipada de parâmetros/corpo/cookies e delegação para services.
3. **Services (`src/services/`)**: orquestração de casos de uso e regras de negócio.
4. **Repositories (`src/repositories/`)**: acesso ao PostgreSQL via Prisma ORM (sempre filtrando por `userId` nas rotas autenticadas).
5. **Domain (`src/domain/`)**: entidades puras, erros de domínio (`AppError`) e cálculos determinísticos (ex.: cálculo de horas líquidas a partir de timestamps e pausas).
6. **Schemas (`src/schemas/`)**: reexportação e composição dos schemas compartilhados de `@sinapse/shared`.
7. **Middlewares & Plugins (`src/middlewares/`, `src/plugins/`)**: tratamento global de erros, contexto de requisição, segurança HTTP (Helmet, CORS, Rate Limit, Cookies) e Swagger UI em `/docs`.

---

## 4. Segurança e Privacidade (Preparação Fase 1 → Execução Fase 2)

- **Senhas:** utilitário `Argon2id` (`src/lib/password.ts`) com memória e paralelismo configurados para resistência a GPU/ASIC.
- **Sessões:** JWT de acesso de curta duração + Refresh Token opaco/assinado armazenado com hash no banco (`RefreshToken.tokenHash`), com rotação e detecção de reuso por família (`familyId`) entregues via cookies `HttpOnly`, `Secure` (em produção) e `SameSite=Lax`.
- **Validação estrita:** toda entrada e saída HTTP passa por compiladores Zod no Fastify 5.
- **Proteção de borda:** `@fastify/helmet`, `@fastify/cors` com whitelist explícita e `@fastify/rate-limit`.
- **Isolamento multi-tenant:** todas as entidades de negócio carregam `userId` indexado; queries nunca confiam apenas no `id` do recurso.

---

## 5. Pontos de Extensão Futuros (Sem Funcionalidades Fictícias)

### 5.1 Google Calendar (Fase 3+)
A tabela `CalendarEvent` já contempla os campos `externalProvider`, `externalEventId` e `externalEtag` para sincronização bidirecional futura via OAuth2 sem quebra de migração.

### 5.2 Assistente de Estudos por IA (Fase Futura — Seção 20)
O contrato `StudyAssistantPort` em `apps/api/src/domain/ai-assistant.contract.ts` define assinaturas futuras para:
- análise de desempenho e gargalos;
- recomendação de disciplinas prioritárias e ajustes de ciclo;
- interpretação estruturada de editais em PDF;
- geração de flashcards e sugestões de revisão espaçada;
- relatórios semanais personalizados.

Nenhuma integração paga ou resposta simulada de IA é exposta ao usuário na Fase 1.
