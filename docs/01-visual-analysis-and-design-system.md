# 01 — Análise Visual e Design System do Sinapse

## 1. Análise das Referências Visuais

A identidade visual do **Sinapse** foi concebida pela fusão disciplinada de três linguagens complementares, evitando qualquer estética genérica de painel administrativo:

### 1.1 Direção Artística Editorial (Inspiração: Cosmos)
- **Atmosfera de galeria noturna:** fundo profundo (`#09090B`) com iluminação ambiental sutil em violeta (`#B8A6FF` em baixíssima opacidade), criando profundidade espacial sem ruído visual.
- **Tipografia editorial de alto contraste:** títulos amplos com *tracking* negativo (`-0.03em`), números de indicadores em destaque com `tabular-nums`, respiro generoso entre blocos e microtextos objetivos em cinza frio (`#A1A1AA`).
- **Artefatos flutuantes e composição curada:** na landing page, cartões leves em órbita sugerem o ecossistema de estudos (horas líquidas, sequência, revisões espaçadas) antes mesmo do primeiro clique.

### 1.2 Fluxo e Movimento Interativo (Inspiração: VEED Onboarding)
- **Progressão conversacional em 5 etapas:** o usuário nunca enfrenta um formulário monolítico; cada etapa responde a uma pergunta única com cartões táteis selecionáveis, feedback imediato e projeção dinâmica (como o cálculo semanal de horas e a contagem regressiva da prova).
- **Continuidade espacial:** transições direcionais suaves (`AnimatePresence`) e indicador de progresso fluido mantêm a sensação de avanço contínuo até a geração do workspace inicial.

### 1.3 Materialidade Apple Liquid Glass (Seletiva)
O **Liquid Glass** do Sinapse não é glassmorphism convencional (apenas fundo semitransparente + `blur`). Ele é estruturado em **5 camadas ópticas**:
1. **Desfoque saturado (`backdrop-filter`)**: `blur(22px) saturate(185%) brightness(1.04)` para preservar crominância do fundo sem lavar as cores.
2. **Tint translúcido direcional**: gradiente suave ajustado ao tema ativo (escuro ou claro).
3. **Refração óptica por filtro SVG (`<feTurbulence>` + `<feDisplacementMap>`)**: aplicada seletivamente via `@supports (backdrop-filter: url(#sinapse-liquid-refract))` em navegadores Chromium, com degradação elegante para `backdrop-filter: blur()` em Safari/Firefox.
4. **Borda especular prismática**: realces internos (`inset`) que simulam luz incidindo na borda chanfrada do vidro.
5. **Brilho cáustico reativo ao cursor (`--glass-mx`, `--glass-my`)**: atualizado por `requestAnimationFrame` diretamente no DOM, sem causar re-renderizações no React.

> **Regra de ouro de legibilidade:** o Liquid Glass é aplicado exclusivamente em **navegação flutuante, modais, Command Palette (`Cmd+K`/`Ctrl+K`), artefatos flutuantes e controles interativos**. Os cards de dados do Bento Grid utilizam superfícies foscas (`SurfaceCard`) para maximizar contraste e reduzir fadiga visual durante longas sessões de estudo.

---

## 2. Design Tokens

### 2.1 Paleta de Cores

| Token | Tema Escuro (Padrão) | Tema Claro (Editorial) | Uso |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#09090B` | `#F6F6F9` | Background principal |
| `--bg-secondary` | `#111113` | `#EFEFF4` | Background secundário e cards base |
| `--bg-surface` | `#18181B` | `#FFFFFF` | Superfícies elevadas e áreas interativas |
| `--text-primary` | `#F5F5F7` | `#0F0F12` | Títulos, métricas e texto principal |
| `--text-secondary` | `#A1A1AA` | `#52525B` | Rótulos, legendas e metadados |
| `--accent-primary` | `#B8A6FF` | `#6D54E8` | Ação primária, destaque ativo, gráficos |
| `--accent-soft` | `rgba(184, 166, 255, 0.14)` | `rgba(109, 84, 232, 0.11)` | Pílulas ativas e halos sutis |
| `--success` | `#86EFAC` | `#16A34A` | Metas cumpridas, acertos e streaks |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | `rgba(15, 15, 18, 0.09)` | Bordas finas de separação |

### 2.2 Tipografia

- **Famílias:** `'Geist', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif` (UI e editorial) e `'Geist Mono', monospace` para cronômetros, atalhos (`⌘K`) e contadores.
- **Escala:**
  - Hero Display: `clamp(2.65rem, 6vw, 4.75rem)` / `line-height: 1.02` / `letter-spacing: -0.035em`
  - Page Title: `1.875rem` – `2.25rem` / `letter-spacing: -0.025em`
  - KPI Hero Number: `2rem` – `2.75rem` / `font-weight: 600` / `font-variant-numeric: tabular-nums`
  - Body / Microcopy: `0.875rem` – `0.9375rem`

### 2.3 Movimento e Acessibilidade

- **Curvas:** `[0.22, 1, 0.36, 1]` (desaceleração editorial suave) e molas calibradas (`stiffness: 340, damping: 28`).
- **`prefers-reduced-motion`:** respeitado globalmente via `<MotionConfig reducedMotion="user">`, hooks no GSAP (`matchMedia`) e regras CSS que desativam partículas, efeito magnético e deslocamento óptico.
- **Modo Desempenho (`data-glass-quality="low"`):** alternável nas Configurações para dispositivos com menor capacidade gráfica.
