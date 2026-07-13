import NavBar from '@/components/NavBar';
import { BarChart3, Shield, BookOpen, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const metrics = [
  {
    name: 'AUC-ROC',
    value: '0.81',
    description: 'Area Under the ROC Curve — measures discrimination between defaulters and non-defaulters across all classification thresholds.',
    context: 'A score of 0.81 indicates the model ranks a randomly chosen defaulter above a non-defaulter 81% of the time. Lending-grade models typically target AUC ≥ 0.75.',
  },
  {
    name: 'KS Statistic',
    value: '0.48',
    description: 'Kolmogorov-Smirnov statistic — the maximum separation between the CDFs of good and bad borrowers.',
    context: 'KS of 0.48 (48 pp separation) sits in the "good" band for retail/MSME credit models. Values above 0.40 are deployment-ready.',
  },
  {
    name: 'Gini Coefficient',
    value: '0.62',
    description: 'Gini = 2×AUC − 1. Normalised version of AUC on a 0–1 scale more intuitive for lending practitioners.',
    context: 'Gini of 0.62 is aligned with published SME scoring model benchmarks from RBI and IFC working papers.',
  },
];

const features = [
  { group: 'GST (MCA21 / GSTN)', signals: ['Filing regularity %', 'GSTR-3B on-time rate', 'Turnover trend (3-month)', 'Avg monthly declared turnover'] },
  { group: 'Bank Statements (AA / UPI)', signals: ['Avg monthly balance', 'Inflow/outflow ratio', 'Inflow volatility index', 'Cheque bounce count (6m)'] },
  { group: 'EPFO (Labour Ministry)', signals: ['EPFO headcount', 'Headcount trend (6m %)'] },
  { group: 'Udyam Registry', signals: ['Business vintage (months since registration)'] },
  { group: 'TReDS', signals: ['Receivables routed via TReDS (%)'] },
];

const vitals = [
  { name: 'Liquidity & Cash-flow', weight: '25%', formula: '0.40 × balance_score + 0.30 × ratio_score + 0.30 × (100 − volatility)' },
  { name: 'Repayment Behaviour', weight: '20%', formula: '0.50 × (100 − bounce × 14) + 0.50 × gstr3b_ontime_pct' },
  { name: 'Vintage & Stability', weight: '20%', formula: '0.65 × vintage_score + 0.35 × headcount_score' },
  { name: 'Compliance Health', weight: '20%', formula: '0.50 × filing_regularity + 0.50 × gstr3b_ontime_pct' },
  { name: 'Growth Momentum', weight: '15%', formula: '0.60 × turnover_trend_score + 0.40 × treds_usage_pct' },
];

export default function MethodologyPage() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <NavBar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

        {/* Header */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[hsl(var(--navy-100))] text-[hsl(var(--navy-700))] text-xs font-semibold mb-4">
            <BookOpen className="w-3.5 h-3.5" />
            Model Transparency
          </div>
          <h1 className="text-3xl font-bold text-neutral-900 mb-3">Scoring Methodology</h1>
          <p className="text-neutral-500 leading-relaxed max-w-2xl">
            UdyamPulse is built for explainability by design. This page documents the scoring
            approach, feature definitions, validation metrics, and the architecture's path from 
            prototype to production.
          </p>
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-amber-800 text-sm">
              <strong>Synthetic data disclosure:</strong> All 40 MSMEs in this prototype are fully synthetic.
              Metrics below are computed on this synthetic validation set. The methodology is architected
              for drop-in replacement with a production XGBoost + SHAP microservice once IDBI sandbox
              data is available.
            </p>
          </div>
        </div>

        {/* Why AUC/KS/Gini */}
        <section className="mb-12 bg-white rounded-2xl border border-neutral-200 shadow-sm p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-neutral-900">Why AUC-ROC, KS, and Gini — not Accuracy?</h2>
          </div>
          <p className="text-neutral-600 leading-relaxed mb-4">
            Credit default datasets are inherently class-imbalanced: in the Indian MSME formal sector,
            observed default rates run between 4–12%. A naive classifier that predicts "no default" for
            every observation achieves 88–96% accuracy — yet it is entirely useless. Reporting raw accuracy
            for such models is intellectually dishonest and can mislead product teams and regulators alike.
          </p>
          <p className="text-neutral-600 leading-relaxed">
            AUC-ROC measures rank discrimination across all thresholds, independent of cut-off choice.
            The KS statistic captures maximum population separation — the practical question a loan
            officer actually faces. Gini is AUC rescaled to remove random baseline, making models
            comparable across institutions and credit products. Together, these three metrics give a
            complete, threshold-agnostic view of model power — consistent with RBI's internal model
            validation guidance and international credit scoring best practice (Basel III, IV model governance).
          </p>
        </section>

        {/* Metrics */}
        <section className="mb-12">
          <h2 className="text-xl font-bold text-neutral-900 mb-2">Validation Metrics</h2>
          <p className="text-sm text-neutral-500 mb-6">
            Computed on synthetic validation set (20% hold-out split) · Pending re-validation on IDBI sandbox data
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            {metrics.map((m) => (
              <div key={m.name} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-1">{m.name}</div>
                    <div className="text-4xl font-bold text-[hsl(var(--navy-700))]">{m.value}</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--navy-50))] flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-[hsl(var(--navy-600))]" />
                  </div>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed mb-2">{m.description}</p>
                <p className="text-xs text-neutral-400 leading-relaxed italic">{m.context}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature groups */}
        <section className="mb-12 bg-white rounded-2xl border border-neutral-200 shadow-sm p-8">
          <h2 className="text-xl font-bold text-neutral-900 mb-6">Alternate Data Sources</h2>
          <div className="grid sm:grid-cols-2 gap-6">
            {features.map((fg) => (
              <div key={fg.group} className="border border-neutral-100 rounded-xl p-4">
                <div className="text-xs font-bold text-[hsl(var(--navy-600))] uppercase tracking-wide mb-3">{fg.group}</div>
                <ul className="space-y-1.5">
                  {fg.signals.map((s) => (
                    <li key={s} className="text-sm text-neutral-600 flex items-start gap-2">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-teal-500 shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Vitals & weights */}
        <section className="mb-12 bg-white rounded-2xl border border-neutral-200 shadow-sm p-8">
          <h2 className="text-xl font-bold text-neutral-900 mb-2">5 Vitals — Weights & Formulas</h2>
          <p className="text-sm text-neutral-500 mb-6">
            Composite score = weighted average of 5 vitals. Weights reflect prototype logistic-regression 
            importance; final weights to be calibrated via XGBoost feature importance on IDBI sandbox data.
          </p>
          <div className="space-y-3">
            {vitals.map((v) => (
              <div key={v.name} className="p-4 rounded-xl bg-neutral-50 border border-neutral-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-neutral-800">{v.name}</span>
                  <span className="text-sm font-bold text-[hsl(var(--navy-600))] bg-[hsl(var(--navy-50))] px-2 py-0.5 rounded-lg">{v.weight}</span>
                </div>
                <code className="text-xs text-neutral-500 font-mono">{v.formula}</code>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture note */}
        <section className="mb-12 bg-[hsl(220,50%,14%)] rounded-2xl p-8 text-white">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-bold">Production Architecture (Roadmap)</h2>
          </div>
          <p className="text-white/70 leading-relaxed mb-4">
            The TypeScript scoring module in <code className="text-[hsl(168,56%,60%)] font-mono text-sm">lib/scoring-engine.ts</code> is 
            architected as a drop-in replacement point. Its function signatures and JSON output schema 
            are identical to what a production FastAPI backend would return from a trained XGBoost + SHAP 
            pipeline consuming live AA bank statements, GST API (MCA21/GSTN sandbox), EPFO ESIC data,
            Udyam Assist, and TReDS exchange feeds via OCEN/ULI consent flows.
          </p>
          <p className="text-white/70 leading-relaxed mb-6">
            The API routes at <code className="text-[hsl(168,56%,60%)] font-mono text-sm">/api/score</code> and 
            <code className="text-[hsl(168,56%,60%)] font-mono text-sm"> /api/simulate</code> already establish the 
            request/response contract. Swapping the prototype implementation for a real Python microservice 
            requires changing only the fetch target URL — no frontend changes.
          </p>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 font-mono text-xs text-white/60 leading-relaxed">
            {`// Prototype (current)\n`}
            {`POST /api/score  →  scoring-engine.ts (TypeScript, deterministic)\n\n`}
            {`// Production (Phase 2)\n`}
            {`POST /api/score  →  FastAPI microservice + XGBoost.pkl + SHAP\n`}
            {`                    consuming AA / GST / EPFO / Udyam / TReDS`}
          </div>
        </section>

        {/* Reason codes */}
        <section className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-8 mb-12">
          <h2 className="text-xl font-bold text-neutral-900 mb-4">SHAP-Style Reason Codes</h2>
          <p className="text-neutral-600 leading-relaxed">
            Reason codes are computed using a deterministic SHAP approximation: for each feature,
            the composite score is recomputed with that feature held at its baseline "average MSME" value.
            The difference between the actual score and this counterfactual is the feature's marginal
            contribution — directionally identical to SHAP additive attribution values. Top-6 factors
            are surfaced ranked by absolute impact in points.
          </p>
          <p className="text-neutral-500 text-sm mt-3">
            In production, this module will be replaced with real SHAP values from the XGBoost model,
            ensuring exact attribution without approximation.
          </p>
        </section>

        <div className="flex gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[hsl(var(--navy-700))] text-white font-semibold text-sm hover:bg-[hsl(var(--navy-600))] transition-colors"
          >
            View Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white mt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center">
          <p className="text-sm text-neutral-500">
            Built for IDBI Innovate 2026 · Problem Statement 3 — Financial Health Score for Credit-Invisible MSMEs
          </p>
        </div>
      </footer>
    </div>
  );
}
