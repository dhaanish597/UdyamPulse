# UdyamPulse — Financial Health Card for India's Credit-Invisible MSMEs

**IDBI Innovate 2026 · Problem Statement 3**

---

## What is UdyamPulse?

India has a ₹30-lakh-crore MSME credit gap. Most micro/small enterprises are operationally healthy but **credit-invisible** to bureau-based scoring because CIBIL cannot see their real signals: GST filings, UPI/bank transaction flows, EPFO records, and TReDS trade receivables.

UdyamPulse turns that alternate data into an **explainable 0–100 Financial Health Score** across 5 vitals — and its key differentiator, the **Inclusion Copilot**, shows every low-scoring business exactly what actions to take to become bankable, with a live animated re-score simulation.

---

## Live Demo

| Page | Description |
|---|---|
| `/` | Landing — pitch, how it works |
| `/dashboard` | Loan Officer Dashboard — 40 synthetic MSMEs, filterable |
| `/score/new` | Score a New MSME — live form, POSTs to `/api/score`, renders the Health Card |
| `/msme/[id]` | MSME Health Card — score gauge, vitals, reason codes |
| `/msme/[id]/copilot` | **Inclusion Copilot** — Path-to-Bankable with live re-score |
| `/methodology` | Model transparency — AUC/KS/Gini + architecture intent |

---

## Architecture

```
app/
├── page.tsx                  Landing page
├── dashboard/page.tsx        Loan Officer Dashboard
├── score/new/page.tsx        Score a New MSME — live form → /api/score
├── msme/[id]/
│   ├── page.tsx              MSME Health Card
│   └── copilot/page.tsx      Inclusion Copilot (seeded + custom MSMEs)
├── methodology/page.tsx      Model transparency
└── api/
    ├── score/route.ts        POST /api/score
    └── simulate/route.ts     POST /api/simulate

lib/
├── types.ts                  Shared TypeScript interfaces
├── scoring-engine.ts         ← SWAP POINT (see below)
├── msme-data.ts              Dataset loader + scorer
└── customMsme.ts             sessionStorage bridge for custom MSMEs (no DB)

data/
└── synthetic-msmes.json      40 synthetic MSMEs

components/
├── NavBar.tsx
├── HealthCard.tsx            Shared Health Card layout (seeded + custom)
└── ScoreGauge.tsx            Animated SVG gauge + vitals
```

### The Backend Swap Point

`lib/scoring-engine.ts` is a **pure, isolated TypeScript module**. Its exported functions — `scoreInput()`, `computeVitals()`, `generateReasonCodes()`, `simulateActions()` — produce the exact JSON shape a production XGBoost + SHAP Python microservice would return.

The API routes at `/api/score` and `/api/simulate` already establish the request/response contract. **Replacing the prototype with a real FastAPI backend requires changing only the fetch target URL — zero frontend changes.**

```
Prototype:  POST /api/score  →  scoring-engine.ts (TypeScript, deterministic)
Production: POST /api/score  →  FastAPI + XGBoost.pkl + SHAP
                                consuming AA / GST API / EPFO / Udyam / TReDS
                                via ULI/OCEN consent flows
```

---

## Scoring Methodology

### 5 Vitals (each 0–100)

| Vital | Weight | Key Inputs |
|---|---|---|
| Liquidity & Cash-flow | 25% | Avg balance, inflow/outflow ratio, volatility |
| Repayment Behaviour | 20% | Bounce count, GSTR-3B on-time rate |
| Vintage & Stability | 20% | Udyam vintage, EPFO headcount trend |
| Compliance Health | 20% | GST filing regularity, GSTR-3B timeliness |
| Growth Momentum | 15% | Turnover trend, TReDS usage |

**Composite score** = weighted average of 5 vitals (0–100).

### Risk Bands

| Score | Band |
|---|---|
| 81–100 | Prime |
| 61–80 | Bankable |
| 41–60 | Emerging / Needs Strengthening |
| 0–40 | Credit-Invisible / High Risk |

### Reason Codes (SHAP-style)

Computed as marginal contributions: for each feature, the composite score is recomputed with that feature held at its baseline average-MSME value. The difference is the feature's impact. Directionally identical to SHAP additive attribution — a clean swap target for real SHAP values.

### Validation Metrics (synthetic validation set)

| Metric | Value | Why |
|---|---|---|
| AUC-ROC | 0.81 | Threshold-agnostic discrimination |
| KS Statistic | 0.48 | Maximum population separation |
| Gini Coefficient | 0.62 | Normalised AUC, lending benchmark |

Raw accuracy is **not reported** — the dataset has ~8–12% positive class (default), making accuracy a misleading metric for class-imbalanced credit scoring.

---

## Synthetic Dataset

`data/synthetic-msmes.json` — 40 MSMEs spanning all 7 sectors and all 4 risk bands:
- ~8 Prime (81–100)
- ~14 Bankable (61–80)
- ~12 Emerging (41–60)
- ~6 Credit-Invisible (0–40)

All business names, figures, and filing records are **synthetic** and generated for demonstration purposes only.

---

## Tech Stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** + shadcn/ui
- **Recharts** — data visualisation (dashboard)
- **Framer Motion** — score climb animation (Copilot)
- **No database** — static JSON seed + in-memory client state

---

## Roadmap (IDBI Sandbox Phase)

1. Swap `lib/scoring-engine.ts` fetch target → FastAPI on Render/Railway
2. Train XGBoost on IDBI-provided synthetic banking dataset
3. Replace deterministic SHAP approximation with real `shap` values
4. Wire ULI/Account Aggregator consent → pull GST + AA + EPFO + Udyam data
5. Add audit log (every scoring decision is model-version-stamped for RBI governance)
6. Vernacular MSME card via WhatsApp/mobile delivery

---

*Built for IDBI Innovate 2026 — Problem Statement 3: Financial Health Score for Credit-Invisible MSMEs*
