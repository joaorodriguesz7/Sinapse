# 🧠 Sinapse — Personal Study Workspace

O **Sinapse** é uma plataforma web full-stack de gerenciamento, planejamento e acompanhamento de estudos, voltada para estudantes universitários, concurseiros e autodidatas que buscam organização, precisão em horas líquidas e estética editorial inspirada no Apple Liquid Glass e no Cosmos.

> **Sinapse — "Domine sua rotina, supere seus limites."**
>
> **Status atual:** Aplicação refinada e pronta para produção **Vercel + Neon PostgreSQL**, com arquitetura simplificada em 5 eixos (`Início`, `Planejamento`, `Disciplinas`, `Revisões`, `Desempenho`), divulgação progressiva de formulários e identidade oficial em Liquid Glass 3D.

---

## 🏗️ Estrutura do Monorepo

```text
Sinapse/
├── apps/
│   ├── web/            # Frontend (React 19, Vite, Tailwind CSS v4, Motion, GSAP, Recharts)
│   └── api/            # Backend (Node.js, TypeScript, Fastify 5, Prisma ORM, Zod, Swagger)
├── packages/
│   ├── ui/             # Design System, Liquid Glass SVG/CSS e componentes visuais
│   ├── shared/         # Contratos Zod, tipos, constantes e helpers puros (horas líquidas)
│   └── config/         # Configurações base de TypeScript
├── docs/               # Análise visual, arquitetura, modelo do banco e roadmap
├── .github/workflows/  # Pipeline CI (lint, typecheck, Prisma, testes e build)
├── docker-compose.yml  # PostgreSQL 16 (America/Sao_Paulo)
└── .env.example
```

---

## 📚 Documentação Técnica

- [01 — Análise Visual e Design System](docs/01-visual-analysis-and-design-system.md)
- [02 — Arquitetura do Sistema](docs/02-architecture.md)
- [03 — Modelo Inicial do Banco de Dados](docs/03-database-model.md)
- [04 — Roadmap Técnico (Fases 1 a 5)](docs/04-roadmap.md)

---

## ⚙️ Pré-requisitos

- **Node.js** `>= 22` (testado com Node `v26.13.0` e npm `11.20.0`)
- **Docker** e **Docker Compose** (para subir o PostgreSQL local)

---

## 🚀 Executando Localmente

### 1. Configurar variáveis de ambiente

```bash
cp .env.example .env
cp .env.example apps/api/.env
```

### 2. Instalar dependências do monorepo

```bash
npm install
```

### 3. Conectar ao Neon PostgreSQL (sem Docker)

Configure no `.env` e `apps/api/.env` as variáveis do seu projeto **Neon PostgreSQL** (`DATABASE_URL` pooled e `DATABASE_URL_UNPOOLED` direta para migrations):

```bash
npm run db:validate
npm run db:generate
npm run db:migrate:deploy -w @sinapse/api
```

### 5. Iniciar API + Frontend simultaneamente

```bash
npm run dev
```

- **Frontend (Landing / Onboarding / Dashboard):** http://localhost:5173
- **API Fastify:** http://localhost:3333
- **Documentação Swagger / OpenAPI:** http://localhost:3333/docs
- **Health check:** http://localhost:3333/health

---

## ✅ Scripts de Qualidade e Build

```bash
npm run build -w @sinapse/shared   # Compila contratos compartilhados
npm run typecheck                  # Verificação estrita TypeScript em todos os workspaces
npm run lint                       # ESLint em todo o monorepo
npm run test                       # Testes unitários e de integração (Vitest)
npm run build                      # Build completo de produção (shared, api, web)
```

---

## ☁️ Arquitetura Vercel + Neon

- **Frontend React/Vite** e **API Fastify Serverless** (`api/index.ts`) implantados juntos via `vercel.json`.
- **Banco Neon PostgreSQL** conectado via `DATABASE_URL` (pooled) e `DATABASE_URL_UNPOOLED` (`directUrl` no Prisma para `prisma migrate deploy`).
- Caso o banco ainda não esteja vinculado no ambiente, o workspace opera com persistência local no navegador sem interromper o uso.

---

**Sinapse — Domine sua rotina, supere seus limites.**
