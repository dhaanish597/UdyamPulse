import Link from 'next/link';
import { ArrowRight, BarChart3, Shield, Zap, TrendingUp, Users, FileText } from 'lucide-react';
import NavBar from '@/components/NavBar';

const stats = [
  { label: 'MSME Credit Gap', value: '₹30L Cr', sub: 'Unmet formal credit demand' },
  { label: 'MSMEs on Udyam', value: '5.1 Cr+', sub: 'Registered enterprises' },
  { label: 'Credit-Invisible', value: '~80%', sub: 'No bureau footprint' },
  { label: 'GDP Contribution', value: '30%', sub: 'Of India\'s GDP' },
];

const steps = [
  {
    icon: Shield,
    step: '01',
    title: 'Consent',
    description: 'MSME owner grants one-time consent via ULI/Account Aggregator. Zero manual paperwork.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: FileText,
    step: '02',
    title: 'Aggregate Alternate Data',
    description: 'GST returns, UPI/bank flows (AA), EPFO headcount, Udyam vintage, and TReDS receivables — pulled in seconds.',
    color: 'bg-teal-50 text-teal-600',
  },
  {
    icon: BarChart3,
    step: '03',
    title: 'Explainable Score',
    description: '0–100 Financial Health Score across 5 vitals, with SHAP-style reason codes and a Path-to-Bankable Copilot.',
    color: 'bg-purple-50 text-purple-600',
  },
];

const vitals = [
  { icon: Zap, title: 'Liquidity & Cash-flow', desc: 'Balance, inflow/outflow ratio, volatility' },
  { icon: Shield, title: 'Repayment Behaviour', desc: 'Bounce count, GSTR-3B on-time rate' },
  { icon: TrendingUp, title: 'Vintage & Stability', desc: 'Business age, headcount trend' },
  { icon: FileText, title: 'Compliance Health', desc: 'GST filing regularity, timeliness' },
  { icon: BarChart3, title: 'Growth Momentum', desc: 'Turnover trend, TReDS usage' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <NavBar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[hsl(220,50%,14%)] text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(220,50%,14%)] via-[hsl(220,46%,20%)] to-[hsl(168,56%,18%)] opacity-90" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-36">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-sm font-medium mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-[hsl(168,56%,60%)] animate-pulse" />
              IDBI Innovate 2026 · Problem Statement 3
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold tracking-tight mb-6">
              Udyam<span className="text-[hsl(168,56%,60%)]">Pulse</span>
            </h1>
            <p className="text-xl lg:text-2xl text-white/80 mb-4 font-light leading-relaxed">
              The Financial Health Card for India's Credit-Invisible MSMEs.
            </p>
            <p className="text-lg text-white/60 mb-12 max-w-2xl leading-relaxed">
              ₹30-lakh-crore in unmet credit demand — not because businesses aren't healthy,
              but because bureau-based scoring can't see them. UdyamPulse turns GST, UPI,
              EPFO, and TReDS data into an explainable 0–100 score that unlocks the next
              loan application.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/score/new"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[hsl(168,56%,34%)] hover:bg-[hsl(168,56%,28%)] text-white font-semibold text-base transition-all shadow-lg shadow-teal-900/30 hover:shadow-xl"
              >
                Score a Business
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-base transition-all"
              >
                Officer Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-3xl lg:text-4xl font-bold text-[hsl(var(--navy-700))] mb-1">{s.value}</div>
                <div className="text-sm font-semibold text-neutral-900 mb-0.5">{s.label}</div>
                <div className="text-xs text-neutral-500">{s.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-neutral-900 mb-4">How UdyamPulse Works</h2>
          <p className="text-lg text-neutral-500 max-w-2xl mx-auto">
            From consent to creditworthiness in under a minute — no branch visits, no paper.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8 relative">
          <div className="hidden md:block absolute top-8 left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-neutral-300 to-transparent" />
          {steps.map((s, i) => (
            <div key={i} className="relative bg-white rounded-2xl border border-neutral-200 p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-[hsl(var(--navy-700))] text-white text-xs font-bold flex items-center justify-center">
                {s.step}
              </div>
              <div className={`w-12 h-12 rounded-xl ${s.color} flex items-center justify-center mb-6`}>
                <s.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-neutral-900 mb-3">{s.title}</h3>
              <p className="text-neutral-500 leading-relaxed">{s.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5 Vitals */}
      <section className="bg-[hsl(220,50%,14%)] text-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">5 Financial Vitals</h2>
            <p className="text-white/60 text-lg max-w-2xl mx-auto">
              Each sub-score is a normalised index, weighted by predictive importance.
              Together they produce a composite 0–100 Financial Health Score.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {vitals.map((v, i) => (
              <div
                key={i}
                className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-6 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[hsl(168,56%,34%)] flex items-center justify-center mb-4">
                  <v.icon className="w-5 h-5 text-white" />
                </div>
                <div className="text-xs font-bold uppercase tracking-wide text-[hsl(168,56%,60%)] mb-2">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <h3 className="font-semibold text-white mb-2 leading-snug">{v.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Inclusion Copilot teaser */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="bg-gradient-to-br from-[hsl(168,56%,34%)] to-[hsl(168,60%,26%)] rounded-3xl p-10 lg:p-16 text-white relative overflow-hidden">
          <div className="absolute right-0 top-0 w-64 h-64 bg-white/5 rounded-full -translate-y-16 translate-x-16" />
          <div className="relative max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-sm font-medium mb-6">
              <Users className="w-3.5 h-3.5" />
              The Differentiator
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Inclusion Copilot</h2>
            <p className="text-white/80 text-lg mb-8 leading-relaxed">
              For every low-scoring business, UdyamPulse doesn't just say "rejected" — 
              it shows a precise Path-to-Bankable with projected point uplifts. Toggle 
              actions, watch the score climb live. It turns a rejection into an onboarding.
            </p>
            <div className="flex flex-wrap gap-3 mb-8">
              {['File GSTR-3B on time → +12 pts', 'Route via TReDS → +8 pts', 'Reduce bounces → +9 pts'].map((action) => (
                <span key={action} className="px-4 py-2 rounded-xl bg-white/15 border border-white/20 text-sm font-medium">
                  {action}
                </span>
              ))}
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[hsl(168,60%,26%)] font-semibold hover:bg-neutral-100 transition-colors"
            >
              Try the Copilot
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-[hsl(var(--navy-700))] flex items-center justify-center">
              <span className="text-white text-xs font-bold">U</span>
            </div>
            <span className="font-semibold text-neutral-900">UdyamPulse</span>
          </div>
          <p className="text-sm text-neutral-500 text-center">
            Built for IDBI Innovate 2026 · Problem Statement 3 — Financial Health Score for Credit-Invisible MSMEs
          </p>
          <div className="flex items-center gap-4 text-sm text-neutral-500">
            <Link href="/methodology" className="hover:text-neutral-900 transition-colors">Methodology</Link>
            <Link href="/dashboard" className="hover:text-neutral-900 transition-colors">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
