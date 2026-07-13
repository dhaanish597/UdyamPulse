'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import NavBar from '@/components/NavBar';
import HealthCard from '@/components/HealthCard';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { saveCustomMsmeInput, CUSTOM_MSME_ID } from '@/lib/customMsme';
import type { MSMEInput, Sector, ScoredMSME, ScoreResult, ReasonCode } from '@/lib/types';

const SECTORS: Sector[] = [
  'Manufacturing', 'Trading', 'Services', 'Textiles',
  'Food Processing', 'Auto Components', 'Handicrafts',
];

const DEFAULT_INPUT: MSMEInput = {
  id: CUSTOM_MSME_ID,
  businessName: 'New Horizon Textiles',
  sector: 'Textiles',
  udyamVintageMonths: 30,
  gst: {
    filingRegularityPct: 68,
    turnoverTrend3mPct: 8,
    gstr3bOnTimePct: 64,
    avgMonthlyTurnover: 650000,
  },
  bank: {
    avgMonthlyBalance: 220000,
    inflowVolatilityIndex: 42,
    inflowOutflowRatio: 1.15,
    bounceCount6m: 2,
  },
  epfo: {
    headcount: 12,
    headcountTrend6mPct: 4,
  },
  tredsUsagePct: 22,
};

function SliderField({
  label, value, onChange, min, max, step = 1, unit = '', hint,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step?: number; unit?: string; hint?: string;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <Label className="text-sm font-medium text-neutral-700">{label}</Label>
        <span className="text-sm font-bold text-[hsl(var(--navy-700))]">
          {value}{unit}
        </span>
      </div>
      <Slider value={[value]} onValueChange={([v]) => onChange(v)} min={min} max={max} step={step} />
      {hint && <p className="text-xs text-neutral-400 mt-1.5">{hint}</p>}
    </div>
  );
}

function NumberField({
  label, value, onChange, min, max, step = 1, hint, prefix,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step?: number; hint?: string; prefix?: string;
}) {
  return (
    <div>
      <Label className="text-sm font-medium text-neutral-700 mb-2 block">{label}</Label>
      <div className="relative">
        {prefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">{prefix}</span>
        )}
        <Input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          className={prefix ? 'pl-7' : ''}
        />
      </div>
      {hint && <p className="text-xs text-neutral-400 mt-1.5">{hint}</p>}
    </div>
  );
}

export default function ScoreNewPage() {
  const [form, setForm] = useState<MSMEInput>(DEFAULT_INPUT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ score: ScoreResult; reasonCodes: ReasonCode[] } | null>(null);

  function update<K extends keyof MSMEInput>(key: K, value: MSMEInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function updateGst<K extends keyof MSMEInput['gst']>(key: K, value: MSMEInput['gst'][K]) {
    setForm((prev) => ({ ...prev, gst: { ...prev.gst, [key]: value } }));
  }
  function updateBank<K extends keyof MSMEInput['bank']>(key: K, value: MSMEInput['bank'][K]) {
    setForm((prev) => ({ ...prev, bank: { ...prev.bank, [key]: value } }));
  }
  function updateEpfo<K extends keyof MSMEInput['epfo']>(key: K, value: MSMEInput['epfo'][K]) {
    setForm((prev) => ({ ...prev, epfo: { ...prev.epfo, [key]: value } }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Scoring failed');
      }
      const json = await res.json();
      const scoreResult: ScoreResult = {
        score: json.score,
        band: json.band,
        vitals: json.vitals,
        loanEligibilityEstimate: json.loanEligibilityEstimate,
      };
      setResult({ score: scoreResult, reasonCodes: json.reasonCodes });
      saveCustomMsmeInput(form);
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const scoredMsme: ScoredMSME | null = result
    ? { ...form, score: result.score, reasonCodes: result.reasonCodes }
    : null;

  return (
    <div className="min-h-screen bg-neutral-50">
      <NavBar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-neutral-500 mb-6">
          <Link href="/" className="flex items-center gap-1 hover:text-neutral-900 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
          <span>/</span>
          <span className="text-neutral-900 font-medium">Score a New MSME</span>
        </div>

        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[hsl(var(--primary))] text-white text-xs font-bold mb-3">
            <Sparkles className="w-3 h-3" />
            Live Scoring
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 mb-1">Score a New MSME</h1>
          <p className="text-neutral-500 text-sm max-w-2xl">
            Enter a business's alternate-data signals below — pre-filled with a plausible example.
            Submitting POSTs to <code className="text-xs bg-neutral-100 px-1.5 py-0.5 rounded">/api/score</code>,
            the same contract a production XGBoost + SHAP backend will serve.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Business Info */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <h2 className="text-sm font-bold text-neutral-900 mb-4 uppercase tracking-wide">Business Info</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <Label className="text-sm font-medium text-neutral-700 mb-2 block">Business Name</Label>
                <Input
                  value={form.businessName}
                  onChange={(e) => update('businessName', e.target.value)}
                  placeholder="e.g. New Horizon Textiles"
                  required
                />
              </div>
              <div>
                <Label className="text-sm font-medium text-neutral-700 mb-2 block">Sector</Label>
                <Select value={form.sector} onValueChange={(v) => update('sector', v as Sector)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SECTORS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <SliderField
                  label="Udyam Vintage"
                  value={form.udyamVintageMonths}
                  onChange={(v) => update('udyamVintageMonths', v)}
                  min={0}
                  max={120}
                  unit=" months"
                  hint="0 months (brand new) → 72 months (6 yrs) is the scored range; longer still counts as max maturity."
                />
              </div>
            </div>
          </div>

          {/* GST & Compliance */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <h2 className="text-sm font-bold text-neutral-900 mb-4 uppercase tracking-wide">GST &amp; Compliance</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              <SliderField
                label="GST Filing Regularity"
                value={form.gst.filingRegularityPct}
                onChange={(v) => updateGst('filingRegularityPct', v)}
                min={0} max={100} unit="%"
              />
              <SliderField
                label="GSTR-3B On-Time Rate"
                value={form.gst.gstr3bOnTimePct}
                onChange={(v) => updateGst('gstr3bOnTimePct', v)}
                min={0} max={100} unit="%"
              />
              <SliderField
                label="Turnover Trend (3m)"
                value={form.gst.turnoverTrend3mPct}
                onChange={(v) => updateGst('turnoverTrend3mPct', v)}
                min={-50} max={50} unit="%"
                hint="-50% (contracting) → +50% (fast growth); 0% is flat."
              />
              <NumberField
                label="Avg Monthly Turnover"
                value={form.gst.avgMonthlyTurnover}
                onChange={(v) => updateGst('avgMonthlyTurnover', v)}
                min={0} max={50000000} step={10000} prefix="₹"
                hint="Typical range ₹1L – ₹50L for micro/small enterprises."
              />
            </div>
          </div>

          {/* Bank & Cash-flow */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <h2 className="text-sm font-bold text-neutral-900 mb-4 uppercase tracking-wide">Bank &amp; Cash-flow</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              <NumberField
                label="Avg Monthly Balance"
                value={form.bank.avgMonthlyBalance}
                onChange={(v) => updateBank('avgMonthlyBalance', v)}
                min={0} max={25000000} step={5000} prefix="₹"
                hint="Scored on a log scale: ₹20k → 0, ₹25L → 100."
              />
              <SliderField
                label="Inflow/Outflow Ratio"
                value={form.bank.inflowOutflowRatio}
                onChange={(v) => updateBank('inflowOutflowRatio', v)}
                min={0.3} max={2.5} step={0.01} unit="x"
                hint="Scored range 0.7x → 1.7x; above 1 means net positive cash generation."
              />
              <SliderField
                label="Inflow Volatility Index"
                value={form.bank.inflowVolatilityIndex}
                onChange={(v) => updateBank('inflowVolatilityIndex', v)}
                min={0} max={100}
                hint="Lower is better — steadier cash flow."
              />
              <NumberField
                label="Cheque Bounces (6m)"
                value={form.bank.bounceCount6m}
                onChange={(v) => updateBank('bounceCount6m', v)}
                min={0} max={20} step={1}
                hint="0 is ideal; each bounce is a repayment-stress flag."
              />
            </div>
          </div>

          {/* EPFO & TReDS */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <h2 className="text-sm font-bold text-neutral-900 mb-4 uppercase tracking-wide">EPFO &amp; TReDS</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              <NumberField
                label="EPFO Headcount"
                value={form.epfo.headcount}
                onChange={(v) => updateEpfo('headcount', v)}
                min={0} max={5000} step={1}
              />
              <SliderField
                label="Headcount Trend (6m)"
                value={form.epfo.headcountTrend6mPct}
                onChange={(v) => updateEpfo('headcountTrend6mPct', v)}
                min={-30} max={30} unit="%"
                hint="-30% (shrinking) → +30% (expanding); 0% is flat."
              />
              <div className="sm:col-span-2">
                <SliderField
                  label="TReDS Usage"
                  value={form.tredsUsagePct}
                  onChange={(v) => update('tredsUsagePct', v)}
                  min={0} max={100} unit="%"
                  hint="Share of receivables routed through TReDS — formalisation signal."
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scoring...
              </>
            ) : (
              'Score This Business'
            )}
          </Button>
        </form>

        {/* Live result */}
        {scoredMsme && (
          <div className="mt-10 pt-10 border-t border-neutral-200">
            <h2 className="text-lg font-bold text-neutral-900 mb-6">Live Health Card</h2>
            <HealthCard msme={scoredMsme} copilotHref={`/msme/${CUSTOM_MSME_ID}/copilot`} />
          </div>
        )}
      </div>
    </div>
  );
}
