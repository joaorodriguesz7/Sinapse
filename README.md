# 🧠 Sinapse — Personal Study Workspace

O **Sinapse** é uma plataforma web full-stack de gerenciamento, planejamento e acompanhamento de estudos, voltada para estudantes universitários, concurseiros e autodidatas que buscam organização, precisão em horas líquidas e estética editorial inspirada no Apple Liquid Glass e no Cosmos.

> **Status atual:** **Fases 1 a 4 concluídas** — Todas as 11 seções operacionais: Auth JWT + Refresh Token Rotation com Argon2id e cookies `HttpOnly`, Onboarding persistido, Disciplinas + CSV, Cronômetro Pomodoro/Tela Cheia/Manual, Calendário Inteligente com FullCalendar, Ciclo Ponderado contínuo, Revisões Espaçadas (`24h/7d/15d/30d/60d`), Questões com penalização, Caderno de Erros, Metas dinâmicas e Analytics completo com exportação JSON/CSV.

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

### 3. Subir o banco PostgreSQL (opcional na Fase 1, obrigatório a partir da Fase 2)

```bash
docker compose up -d
```

### 4. Validar schema Prisma e gerar client

```bash
npm run db:validate
npm run db:generate
```

*(Quando o PostgreSQL estiver rodando e quiser criar as tabelas: `npm run db:migrate`)*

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

## 🧪 Notas sobre a Fase 1 (Dados Demonstrativos)

Na Fase 1, o Dashboard exibe explicitamente o selo **Modo demonstração (Fase 1)** e consome `GET /api/v1/dashboard/demo` (com fallback transparente para o motor demonstrativo local caso a API não esteja ativa). As escolhas feitas no **Onboarding** (`/onboarding`) e as sessões cronometradas no **Iniciar sessão** são persistidas localmente para refletir imediatamente metas, disciplinas, contagem regressiva e horas líquidas no workspace, preparando a transição limpa para persistência autenticada no PostgreSQL na **Fase 2**.

---

**Sinapse — O seu futuro começa com foco.**
