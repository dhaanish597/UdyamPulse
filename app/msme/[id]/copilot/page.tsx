'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Circle, Zap, TrendingUp, FileText, Clock, Users, AlertCircle } from 'lucide-react';
import NavBar from '@/components/NavBar';
import ScoreGauge from '@/components/ScoreGauge';
import { getScoredMSMEById } from '@/lib/msme-data';
import { simulateActions, scoreInput, computeVitals, generateReasonCodes } from '@/lib/scoring-engine';
import { loadCustomMsmeInput, CUSTOM_MSME_ID } from '@/lib/customMsme';
import type { ActionId, ScoreResult, ScoredMSME, MSMEInput } from '@/lib/types';
import { notFound } from 'next/navigation';

const ACTION_DEFS: Array<{
  id: ActionId;
  icon: typeof Zap;
  title: string;
  description: string;
  timeframe: string;
}> = [
  {
    id: 'file_gst_on_time',
    icon: FileText,
    title: 'File GSTR-3B on time for 3 months',
    description: 'Consistent, on-time GST filing is the highest-impact compliance signal available. Brings GSTR-3B timeliness up by 25 pp and filing regularity by 15 pp.',
    timeframe: '3 months',
  },
  {
    id: 'reduce_bounce',
    icon: Zap,
    title: 'Eliminate cheque bounces (next 6 months)',
    description: 'Maintain sufficient balance before payment dates. Each bounce is a visible repayment-stress flag. Reducing count by 3 materially improves the repayment vital.',
    timeframe: '1–3 months',
  },
  {
    id: 'route_treds',
    icon: TrendingUp,
    title: 'Route receivables via TReDS',
    description: 'Onboarding to TReDS formalises your receivables pipeline, adds an institutional trust signal, and reduces inflow volatility. TReDS usage rises by 40 pp.',
    timeframe: '2–4 weeks',
  },
  {
    id: 'build_vintage',
    icon: Clock,
    title: 'Sustain operations for 6 more months',
    description: 'Business vintage is a durable survivorship signal. 6 months of continued, complaint-free operation directly improves the Vintage & Stability vital.',
    timeframe: '6 months',
  },
  {
    id: 'stabilize_headcount',
    icon: Users,
    title: 'Stabilise and grow headcount (EPFO)',
    description: 'A flat or growing EPFO headcount signals operational resilience. Reporting stable employment improves the Vintage & Stability sub-score.',
    timeframe: '1 month',
  },
];

function fmt(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
}

function bandLabel(score: number): string {
  if (score >= 81) return 'Prime';
  if (score >= 61) return 'Bankable';
  if (score >= 41) return 'Emerging';
  return 'High Risk';
}

function bandColor(score: number): string {
  if (score >= 81) return '#0d9488';
  if (score >= 61) return '#2563eb';
  if (score >= 41) return '#d97706';
  return '#dc2626';
}

function buildScoredMsme(input: MSMEInput): ScoredMSME {
  const vitals = computeVitals(input);
  const score = scoreInput(input);
  const reasonCodes = generateReasonCodes(input, vitals);
  return { ...input, score, reasonCodes };
}

export default function CopilotPage({ params }: { params: { id: string } }) {
  const isCustom = params.id === CUSTOM_MSME_ID;

  const seededMsme = useMemo(
    () => (isCustom ? undefined : getScoredMSMEById(params.id)),
    [params.id, isCustom]
  );

  // undefined = not checked yet (client-only sessionStorage), null = checked and missing
  const [customInput, setCustomInput] = useState<MSMEInput | null | undefined>(undefined);

  useEffect(() => {
    if (!isCustom) return;
    setCustomInput(loadCustomMsmeInput());
  }, [isCustom]);

  const msmeData: ScoredMSME | null = isCustom
    ? (customInput ? buildScoredMsme(customInput) : null)
    : (seededMsme ?? null);

  const [selected, setSelected] = useState<Set<ActionId>>(new Set());
  const [applied, setApplied] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [animTarget, setAnimTarget] = useState<ScoreResult | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [finalScore, setFinalScore] = useState<ScoreResult | null>(null);

  // Compute individual uplifts for each action (local pure-function preview)
  const individualUplifts = useMemo(() => {
    if (!msmeData) return [];
    return ACTION_DEFS.map(({ id }) => {
      const sim = simulateActions(msmeData, [id]);
      return { id, uplift: sim.projectedUplift };
    });
  }, [msmeData]);

  // Projected score for selected actions (preview)
  const projection = useMemo(() => {
    if (!msmeData || selected.size === 0) return null;
    return simulateActions(msmeData, Array.from(selected));
  }, [msmeData, selected]);

  const projectedScore = projection?.score.score ?? msmeData?.score.score ?? 0;
  const upliftTotal = msmeData ? projectedScore - msmeData.score.score : 0;

  function toggleAction(id: ActionId) {
    if (applied) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleApply() {
    if (!msmeData || selected.size === 0 || animating) return;
    setApplyError(null);

    if (isCustom && customInput) {
      // Custom (non-seeded) MSMEs go through the live API to prove the
      // frontend/backend contract, rather than the direct in-process import.
      setAnimating(true);
      try {
        const res = await fetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input: customInput, actionIds: Array.from(selected) }),
        });
        if (!res.ok) throw new Error('Re-score request failed');
        const sim = await res.json();
        setAnimTarget(sim.score);
      } catch {
        setAnimating(false);
        setApplyError('Could not reach /api/simulate. Please try again.');
      }
    } else {
      const sim = simulateActions(msmeData, Array.from(selected));
      setAnimTarget(sim.score);
      setAnimating(true);
    }
  }

  useEffect(() => {
    if (!animating || !animTarget) return;
    const timer = setTimeout(() => {
      setFinalScore(animTarget);
      setAnimating(false);
      setApplied(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [animating, animTarget]);

  const bandImproved = !!msmeData && finalScore && finalScore.band !== msmeData.score.band && finalScore.score >= 61 && msmeData.score.score < 61;

  // --- Not-found / loading states ---

  if (!isCustom && !seededMsme) notFound();

  if (isCustom && customInput === undefined) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <NavBar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-neutral-400 text-sm">
          Loading...
        </div>
      </div>
    );
  }

  if (isCustom && customInput === null) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <NavBar />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <AlertCircle className="w-8 h-8 text-neutral-300 mx-auto mb-4" />
          <h1 className="text-lg font-bold text-neutral-900 mb-2">No custom score found</h1>
          <p className="text-sm text-neutral-500 mb-6">
            This Copilot session isn't available — score a business first to unlock its Path-to-Bankable plan.
          </p>
          <Link
            href="/score/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[hsl(var(--primary))] text-white font-semibold text-sm hover:bg-[hsl(220,50%,22%)] transition-colors"
          >
            Score a New MSME
          </Link>
        </div>
      </div>
    );
  }

  const msmeDataSafe = msmeData!;

  return (
    <div className="min-h-screen bg-neutral-50">
      <NavBar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-neutral-500 mb-6">
          <Link
            href={isCustom ? '/score/new' : `/msme/${msmeDataSafe.id}`}
            className="flex items-center gap-1 hover:text-neutral-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isCustom ? 'Score a New MSME' : 'Health Card'}
          </Link>
          <span>/</span>
          <span className="text-neutral-900 font-medium">Inclusion Copilot</span>
        </div>

        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[hsl(168,56%,34%)] text-white text-xs font-bold mb-3">
            <Zap className="w-3 h-3" />
            Inclusion Copilot — Path to Bankable
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 mb-1">{msmeDataSafe.businessName}</h1>
          <p className="text-neutral-500 text-sm">
            Select the actions this business can take, and watch the projected score update in real time.
          </p>
        </div>

        {/* Success banner */}
        {bandImproved && (
          <div className="mb-6 bg-teal-50 border border-teal-200 rounded-2xl p-5 flex items-start gap-4">
            <CheckCircle2 className="w-6 h-6 text-teal-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-teal-800 font-bold text-base">This business just became Bankable</p>
              <p className="text-teal-700 text-sm mt-0.5">
                By taking these actions, {msmeDataSafe.businessName} crosses the creditworthiness threshold —
                eligible for a formal working-capital loan of {fmt(finalScore!.loanEligibilityEstimate)}.
              </p>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-5 gap-6">

          {/* Score panel (left, 2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-neutral-700">
                  {applied ? 'Updated Score' : 'Projected Score'}
                </h2>
                {!applied && upliftTotal > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-700 text-xs font-bold">
                    +{upliftTotal} pts projected
                  </span>
                )}
              </div>
              <ScoreGauge
                score={msmeDataSafe.score}
                targetScore={
                  animating ? (animTarget ?? msmeDataSafe.score) :
                  applied ? finalScore! :
                  (projection?.score ?? msmeDataSafe.score)
                }
                animate={animating}
              />
            </div>

            {/* Before / After */}
            <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5">
              <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-3">
                {applied ? 'Before vs After' : 'Current vs Projected'}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                  <div className="text-xs text-neutral-500 mb-1">Current</div>
                  <div className="text-2xl font-bold" style={{ color: bandColor(msmeDataSafe.score.score) }}>{msmeDataSafe.score.score}</div>
                  <div className="text-xs font-medium mt-0.5" style={{ color: bandColor(msmeDataSafe.score.score) }}>
                    {bandLabel(msmeDataSafe.score.score)}
                  </div>
                </div>
                <div
                  className="text-center p-3 rounded-xl border"
                  style={{
                    backgroundColor: `${bandColor(projectedScore)}18`,
                    borderColor: `${bandColor(projectedScore)}40`,
                  }}
                >
                  <div className="text-xs text-neutral-500 mb-1">{applied ? 'After' : 'Projected'}</div>
                  <div className="text-2xl font-bold" style={{ color: bandColor(projectedScore) }}>{projectedScore}</div>
                  <div className="text-xs font-medium mt-0.5" style={{ color: bandColor(projectedScore) }}>
                    {bandLabel(projectedScore)}
                  </div>
                </div>
              </div>
              {upliftTotal > 0 && (
                <div className="mt-3 text-center text-sm font-bold text-teal-700">
                  Net uplift: +{upliftTotal} pts
                </div>
              )}
            </div>

            {applyError && (
              <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {applyError}
              </div>
            )}

            {/* Apply button */}
            {!applied && (
              <button
                onClick={handleApply}
                disabled={selected.size === 0 || animating}
                className="w-full py-3.5 rounded-2xl font-bold text-white text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: selected.size > 0
                    ? 'linear-gradient(135deg, hsl(168,56%,34%), hsl(220,46%,28%))'
                    : '#d1d5db',
                }}
              >
                {animating ? 'Applying Re-score...' : `Apply & Re-score (${selected.size} action${selected.size !== 1 ? 's' : ''})`}
              </button>
            )}
          </div>

          {/* Actions checklist (right, 3 cols) */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm">
              <div className="px-6 py-4 border-b border-neutral-100">
                <h2 className="font-bold text-neutral-900">Path-to-Bankable Actions</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Each action shows the projected score uplift. Toggle to include in your simulation.
                </p>
              </div>
              <div className="divide-y divide-neutral-100">
                {ACTION_DEFS.map(({ id, icon: Icon, title, description, timeframe }) => {
                  const upliftData = individualUplifts.find((u) => u.id === id);
                  const isSelected = selected.has(id);
                  const uplift = upliftData?.uplift ?? 0;

                  return (
                    <button
                      key={id}
                      onClick={() => toggleAction(id)}
                      disabled={applied}
                      className={`w-full text-left p-5 transition-colors ${
                        applied ? 'opacity-60 cursor-default' :
                        isSelected ? 'bg-teal-50' : 'hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`shrink-0 mt-0.5 w-5 h-5 ${isSelected ? 'text-teal-600' : 'text-neutral-300'}`}>
                          {isSelected ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 mb-1.5">
                            <div className="flex items-center gap-2">
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                                isSelected ? 'bg-teal-100' : 'bg-neutral-100'
                              }`}>
                                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-teal-600' : 'text-neutral-500'}`} />
                              </div>
                              <span className="text-sm font-semibold text-neutral-800">{title}</span>
                            </div>
                            <div className="shrink-0 flex items-center gap-2">
                              <span className={`text-sm font-bold px-2 py-0.5 rounded-lg ${
                                uplift > 0 ? 'bg-teal-100 text-teal-700' : 'bg-neutral-100 text-neutral-500'
                              }`}>
                                {uplift > 0 ? `+${uplift}` : uplift} pts
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-neutral-500 leading-relaxed mb-2">{description}</p>
                          <span className="inline-flex items-center gap-1 text-xs text-neutral-400">
                            <Clock className="w-3 h-3" />
                            Est. timeframe: {timeframe}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {applied && finalScore && (
                <div className="p-5 border-t border-neutral-100 bg-teal-50 rounded-b-2xl">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-teal-800 mb-1">Re-score complete</p>
                      <p className="text-xs text-teal-700">
                        New score: {finalScore.score}/100 · {finalScore.band} ·
                        Loan eligibility: {finalScore.loanEligibilityEstimate > 0 ? fmt(finalScore.loanEligibilityEstimate) : 'not yet eligible'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Disclaimer */}
            <p className="text-xs text-neutral-400 mt-3 px-1 leading-relaxed">
              Projections are deterministic simulations on synthetic data, for demonstration purposes.
              In production, re-scoring uses refreshed AA/GST/EPFO data via ULI/OCEN consent flows.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
