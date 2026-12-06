# FC Mobile Draft Simulator & Pity Analysis

A rigorous mathematical analyzer, finite-budget Monte Carlo risk simulator, and interactive draw tester for **FC Mobile Draft & Pity** mechanics. Built with React 19, TypeScript, Tailwind CSS v4, and Vite.

---

## 🌟 Key Features

### 1. Consolidated Rate Analysis via Markov Engine (`Markov Analysis` / `Phân tích Markov`)
- **Exact Analytical Solver**: Computes the exact stationary distribution across the 700 `(pity_A, pity_B)` state space with numerical precision `< 10⁻¹⁵`.
- **Side-by-Side Comparison**: Contrasts **Base Rate** against **Consolidated Rate** (effective long-run rate after pity) across all 11 OVR tiers (`x` down to `x - 10`), pool groupings (Pool A, Pool B, Pool C), and the top jackpot card (Max OVR `x`).
- **Interactive SVG Bar Chart**: Toggle views between `All 11 OVR Tiers` and `Zoom Pool A & B`; hover over any column to inspect exact probabilities and average expected draws per card.
- **Detailed Decomposition Table**: Displays base rates, internal pool shares, consolidated rates, pity uplift factors, and expected draws.

### 2. Budget & Risk Monte Carlo Simulator (`Monte Carlo Sim` / `Mô phỏng Monte Carlo`)
- **Non-Blocking Chunked Execution**: Runs 10,000 to 100,000+ parallel simulation scenarios with smooth, responsive progress updates.
- **Empirical vs. Exact Theoretical Baseline**: Renders simulated Monte Carlo results side-by-side with exact **Finite-K Dynamic Programming (DP)** theoretical benchmarks (`solveFiniteBudgetExact`) for `≥ 1 Pool A`, `≥ 1 Max OVR`, and mean card yields.
- **Luck Percentiles (5 Distinct Tiers)**:
  - `10% of players (Very Lucky)`
  - `25% of players (Lucky)`
  - `50% of players (Median)`
  - `75% of players (Slow)`
  - `90% of players (Unlucky)`
- **Two Dedicated Cumulative Success Probability Curves (Separated & Optimized)**:
  - **Pool A Curve (1 → 140 draws)**: Scoped to 2 full guarantee cycles, highlighting steep vertical probability jumps at Hard Pity A milestones (`b = 70`, `2b = 140`).
  - **Max OVR Curve (1 → 700 draws)**: Extended horizon providing complete visibility past the mean expected draw threshold (~435 draws) up to the **80% Safe Zone** threshold (~700 draws).
  - **Three Color-Coded Risk Zones**:
    - *Risk Zone (< 50%)*: Soft tinted red background.
    - *Consideration Zone (50% – 80%)*: Soft tinted amber background.
    - *Safe Zone (≥ 80%)*: Soft tinted emerald background.
  - **Automatic Milestone Thresholds**: Computes draw requirements needed to hit 50% (50/50 Chance), 80% (Safe Zone), and 90% (High Confidence).
  - **Dynamic Inspection Tooltip**: Inspects cumulative probability at any draw count with real-world player outcome explanations (e.g., out of 100 players, how many have pulled the card vs. missed).

### 3. Interactive Mathematical Formula Inspection
- Clicking on **any computed metric** across the entire UI (rates, yields, expected pulls, exact DP values, luck percentiles) opens an interactive modal:
  - Step-by-step mathematical derivation and formal formulas.
  - Substituted numerical variables matching the user's active configuration.
  - Practical interpretation of the statistical meaning for players.

### 4. Live Draft Tester (`Live Draft` / `Thử nghiệm Draft`)
- Interactive single-draw (`1x`) and multi-draw (`10x`) simulator driven by the exact draw state machine (`stepSinglePull`).
- Real-time pity progress tracking toward Pool A (`b`) and Pool B (`a`) guarantees.
- Collision resolution: **Hard Pity A strictly overrides Hard Pity B with 100% priority** on simultaneous trigger collisions.
- Accumulated inventory by OVR and comprehensive per-draw history log.

### 5. Flexible Configuration & Bilingual Support (`English` / `Tiếng Việt`)
- Unbounded parameter settings: Max OVR (`x`), Draw Budget (`K`), Pool B Pity (`a`), Pool A Pity (`b`), Monte Carlo Iterations (`N`).
- Base drop rate table with one-click proportional normalization to 100%.
- Instant language toggle between **English** and **Tiếng Việt**, persisted in `localStorage`.

---

## 📐 Pity Mechanics & State Machine

On every draw, both pity counters increment by 1 (`pity_A += 1`, `pity_B += 1`):

1. **Case 1 — Hard Pity A Trigger (`pity_A >= b`)**:
   - Strictly guarantees a **Pool A** card.
   - Absolute priority over Pool B, even when `pity_B >= a` occurs simultaneously.
   - Resets both counters to zero: `pity_A = 0`, `pity_B = 0`.
2. **Case 2 — Hard Pity B Trigger (`pity_B >= a` and `pity_A < b`)**:
   - Pool C is suppressed; its probability is redirected into **Pool B** (`1 - pA`).
   - Pool A retains its natural base probability `pA`.
   - If Pool A hits naturally: Both counters reset to zero (`pity_A = 0`, `pity_B = 0`).
   - If Pool B hits: Resets `pity_B = 0` only; `pity_A` progress is preserved.
3. **Case 3 — Normal Draw (`pity_A < b` and `pity_B < a`)**:
   - Drawn according to base probabilities `(pA, pB, pC)`.
   - Pool A hit: Resets both counters to zero.
   - Pool B hit: Resets `pity_B = 0`, preserves `pity_A`.
   - Pool C hit: Both counters remain unchanged.

---

## 🛠️ Tech Stack

- **Frontend Core**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4 (`@import "tailwindcss";`), Lucide Icons
- **Typography**: Outfit, Plus Jakarta Sans, JetBrains Mono
- **Unit Testing**: Node.js Test Runner (`node:test` via `tsx`)

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (or 20+)
- `npm`

### Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (default at http://localhost:3000)
npm run dev
```

### Verification & Testing Commands

```bash
# Run unit tests for analytical Markov solvers, DP engines, and formula generators
npx --yes tsx --test src/engine/gachaMath.test.ts src/engine/formulaExplanations.test.ts

# Type-check TypeScript codebase (Lint)
npm run lint

# Build production bundle
npm run build
```

---

## 📁 Project Structure

```text
├── index.html                       # HTML entry point with synchronized SEO & metadata
├── metadata.json                    # Applet metadata configuration
├── package.json
├── README.md                        # Complete project documentation
├── src/
│   ├── App.tsx                      # Root component, state coordination, Monte Carlo timer
│   ├── main.tsx                     # React DOM entry point
│   ├── index.css                    # Tailwind CSS v4 imports and font configurations
│   ├── components/
│   │   ├── TopBar.tsx               # Navigation tabs and language selector trigger
│   │   ├── LanguageDropdown.tsx     # Language menu (English / Tiếng Việt)
│   │   ├── ConfigSidebar.tsx        # Simulation parameters and base rate table editor
│   │   ├── MarkovAnalyticsTab.tsx   # Exact Markov stationary distribution tab, chart & table
│   │   ├── MonteCarloTab.tsx        # Monte Carlo budget simulation, luck percentiles & CDF curves
│   │   ├── FormulaModal.tsx         # Interactive mathematical formula explanation modal
│   │   └── LiveDraftTab.tsx         # Interactive 1x/10x live draw simulator tab
│   ├── engine/
│   │   ├── types.ts                 # TypeScript interfaces for SimulatorParams, Markov, Monte Carlo
│   │   ├── defaults.ts              # Default 11-tier FC Mobile parameters and normalization utilities
│   │   ├── gachaMath.ts             # Markov solver, Finite-K DP, Monte Carlo engine & state machine
│   │   ├── gachaMath.test.ts        # 12 deterministic unit tests for mathematical correctness
│   │   ├── formulaExplanations.ts   # Analytical formula generator & variable substitution engine
│   │   └── formulaExplanations.test.ts # Tests verifying mathematical explanation generation
│   └── i18n/
│       └── translations.ts          # Comprehensive bilingual localization dictionary (en / vi)
```

---

## 👤 Author

©2026 All right reserved · [https://github.com/dangthaihoabt](https://github.com/dangthaihoabt)
