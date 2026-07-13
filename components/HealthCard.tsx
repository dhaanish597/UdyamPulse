import Link from 'next/link';
import {
  ArrowRight, ArrowUpCircle, ArrowDownCircle,
  Building2, Calendar, Users, Banknote, TrendingUp,
} from 'lucide-react';
import ScoreGauge from '@/components/ScoreGauge';
import type { ScoredMSME } from '@/lib/types';

function fmt(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
}

const bandConfig = {
  'Prime': { label: 'Prime', bg: 'bg-teal-100 border-teal-200', text: 'text-teal-800', bar: 'bg-teal-500' },
  'Bankable': { label: 'Bankable', bg: 'bg-blue-100 border-blue-200', text: 'text-blue-800', bar: 'bg-blue-500' },
  'Emerging / Needs Strengthening': { label: 'Emerging / Needs Strengthening', bg: 'bg-amber-100 border-amber-200', text: 'text-amber-800', bar: 'bg-amber-500' },
  'Credit-Invisible / High Risk': { label: 'Credit-Invisible / High Risk', bg: 'bg-red-100 border-red-200', text: 'text-red-800', bar: 'bg-red-500' },
};

interface HealthCardProps {
  msme: ScoredMSME;
  /** href for the "Open Inclusion Copilot" CTA */
  copilotHref: string;
}

export default function HealthCard({ msme, copilotHref }: HealthCardProps) {
  const { score, reasonCodes } = msme;
  const bcfg = bandConfig[score.band];
  const showCopilot = score.score < 61;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 mb-1">{msme.businessName}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-500">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {msme.sector}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {msme.udyamVintageMonths} months on Udyam
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {msme.epfo.headcount} employees (EPFO)
            </span>
          </div>
        </div>
        <div className={`inline-flex items-center px-4 py-2 rounded-xl border text-sm font-semibold ${bcfg.bg} ${bcfg.text}`}>
          {bcfg.label}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">

        {/* Left: Score Gauge + Eligibility */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <ScoreGauge score={score} />
          </div>

          {/* Loan Eligibility */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <Banknote className="w-4 h-4 text-teal-600" />
              <span className="text-sm font-semibold text-neutral-700">Indicative Loan Eligibility</span>
            </div>
            {score.loanEligibilityEstimate > 0 ? (
              <>
                <div className="text-3xl font-bold text-teal-700 mb-1">{fmt(score.loanEligibilityEstimate)}</div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Working capital estimate based on {score.score >= 81 ? '6×' : score.score >= 61 ? '4×' : '2×'} avg monthly
                  turnover. Subject to lender underwriting.
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-red-600 mb-1">Not Eligible</div>
                <p className="text-xs text-neutral-400">Score below 41 — see Inclusion Copilot to improve.</p>
              </>
            )}
          </div>

          {/* Key Metrics */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-neutral-700 mb-4">Key Metrics</h3>
            <div className="space-y-3">
              {[
                { label: 'Avg Monthly Turnover', value: fmt(msme.gst.avgMonthlyTurnover) },
                { label: 'Avg Monthly Balance', value: fmt(msme.bank.avgMonthlyBalance) },
                { label: 'GST Filing Rate', value: `${msme.gst.filingRegularityPct}%` },
                { label: 'Bounces (6m)', value: `${msme.bank.bounceCount6m}` },
                { label: 'TReDS Usage', value: `${msme.tredsUsagePct}%` },
                { label: 'Turnover Trend', value: `${msme.gst.turnoverTrend3mPct >= 0 ? '+' : ''}${msme.gst.turnoverTrend3mPct}% (3m)` },
              ].map((row) => (
                <div key={row.label} className="flex justify-between items-center">
                  <span className="text-xs text-neutral-500">{row.label}</span>
                  <span className="text-xs font-semibold text-neutral-800">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Reason Codes + Copilot CTA */}
        <div className="lg:col-span-2 space-y-4">

          {/* Reason Codes */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-neutral-900">Score Drivers</h2>
                <p className="text-sm text-neutral-500 mt-0.5">
                  SHAP-style attribution — top factors by marginal contribution
                </p>
              </div>
              <TrendingUp className="w-5 h-5 text-neutral-400" />
            </div>
            <div className="space-y-3">
              {reasonCodes.map((rc, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-4 p-4 rounded-xl border ${
                    rc.direction === 'positive'
                      ? 'bg-teal-50 border-teal-100'
                      : 'bg-red-50 border-red-100'
                  }`}
                >
                  <div className={`shrink-0 mt-0.5 ${rc.direction === 'positive' ? 'text-teal-600' : 'text-red-500'}`}>
                    {rc.direction === 'positive'
                      ? <ArrowUpCircle className="w-5 h-5" />
                      : <ArrowDownCircle className="w-5 h-5" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-sm font-semibold text-neutral-800">{rc.factor}</span>
                      <span className={`shrink-0 text-sm font-bold ${rc.direction === 'positive' ? 'text-teal-700' : 'text-red-600'}`}>
                        {rc.direction === 'positive' ? '+' : ''}{rc.impactPts} pts
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">{rc.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Inclusion Copilot CTA */}
          {showCopilot && (
            <div className="bg-gradient-to-br from-[hsl(220,46%,28%)] to-[hsl(168,56%,26%)] rounded-2xl p-6 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-white/60 mb-2">Inclusion Copilot</div>
                  <h3 className="text-xl font-bold mb-2">This business can become Bankable</h3>
                  <p className="text-white/70 text-sm leading-relaxed mb-5">
                    See a step-by-step Path-to-Bankable with projected point uplifts for each action.
                    Watch the score climb live as you toggle improvements.
                  </p>
                  <Link
                    href={copilotHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[hsl(168,60%,26%)] font-semibold text-sm hover:bg-neutral-100 transition-colors shadow"
                  >
                    Open Inclusion Copilot
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="shrink-0 w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center">
                  <TrendingUp className="w-8 h-8 text-white/80" />
                </div>
              </div>
            </div>
          )}

          {/* Already bankable message */}
          {!showCopilot && score.score >= 61 && (
            <div className="bg-teal-50 border border-teal-200 rounded-2xl p-5">
              <p className="text-teal-800 font-semibold text-sm">
                This business meets the Bankable threshold.
                A loan officer can proceed to underwriting with this UdyamPulse Health Card.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
