'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, TrendingUp, Users, BarChart3, Search, Filter } from 'lucide-react';
import NavBar from '@/components/NavBar';
import { getAllScoredMSMEs } from '@/lib/msme-data';
import type { RiskBand, Sector } from '@/lib/types';

const ALL_SECTORS: Sector[] = [
  'Manufacturing', 'Trading', 'Services', 'Textiles',
  'Food Processing', 'Auto Components', 'Handicrafts',
];
const ALL_BANDS: RiskBand[] = [
  'Prime', 'Bankable', 'Emerging / Needs Strengthening', 'Credit-Invisible / High Risk',
];

const bandConfig: Record<RiskBand, { label: string; bg: string; text: string; dot: string }> = {
  'Prime': { label: 'Prime', bg: 'bg-teal-100', text: 'text-teal-700', dot: 'bg-teal-500' },
  'Bankable': { label: 'Bankable', bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  'Emerging / Needs Strengthening': { label: 'Emerging', bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
  'Credit-Invisible / High Risk': { label: 'High Risk', bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' },
};

function fmt(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${n}`;
}

function ScoreBadge({ score, band }: { score: number; band: RiskBand }) {
  const cfg = bandConfig[band];
  const color = band === 'Prime' ? '#0d9488' : band === 'Bankable' ? '#2563eb' : band === 'Emerging / Needs Strengthening' ? '#d97706' : '#dc2626';
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
        style={{ background: `conic-gradient(${color} ${score * 3.6}deg, #e5e7eb ${score * 3.6}deg)` }}
      >
        <div className="w-7 h-7 bg-white rounded-full flex items-center justify-center">
          <span className="text-xs font-bold" style={{ color }}>{score}</span>
        </div>
      </div>
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
        {cfg.label}
      </span>
    </div>
  );
}

export default function DashboardPage() {
  const all = useMemo(() => getAllScoredMSMEs(), []);
  const [search, setSearch] = useState('');
  const [bandFilter, setBandFilter] = useState<RiskBand | 'All'>('All');
  const [sectorFilter, setSectorFilter] = useState<Sector | 'All'>('All');

  const filtered = useMemo(() =>
    all.filter((m) => {
      const matchSearch = m.businessName.toLowerCase().includes(search.toLowerCase()) ||
        m.sector.toLowerCase().includes(search.toLowerCase());
      const matchBand = bandFilter === 'All' || m.score.band === bandFilter;
      const matchSector = sectorFilter === 'All' || m.sector === sectorFilter;
      return matchSearch && matchBand && matchSector;
    }),
    [all, search, bandFilter, sectorFilter]
  );

  const summary = useMemo(() => ({
    total: all.length,
    avgScore: Math.round(all.reduce((s, m) => s + m.score.score, 0) / all.length),
    bankableOrAbove: all.filter((m) => m.score.score >= 61).length,
    bankablePct: Math.round(all.filter((m) => m.score.score >= 61).length / all.length * 100),
    totalEligible: all.reduce((s, m) => s + m.score.loanEligibilityEstimate, 0),
  }), [all]);

  return (
    <div className="min-h-screen bg-neutral-50">
      <NavBar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-neutral-900 mb-1">Loan Officer Dashboard</h1>
          <p className="text-neutral-500">UdyamPulse Financial Health Scores — synthetic dataset · 40 MSMEs</p>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { icon: Users, label: 'Total MSMEs', value: summary.total, sub: 'In dataset', color: 'text-blue-600', bg: 'bg-blue-50' },
            { icon: BarChart3, label: 'Avg Health Score', value: summary.avgScore, sub: 'Portfolio average', color: 'text-teal-600', bg: 'bg-teal-50' },
            { icon: TrendingUp, label: 'Bankable or Above', value: `${summary.bankableOrAbove} (${summary.bankablePct}%)`, sub: 'Score ≥ 61', color: 'text-green-600', bg: 'bg-green-50' },
            { icon: TrendingUp, label: 'Total Eligible Credit', value: fmt(summary.totalEligible), sub: 'Indicative estimate', color: 'text-amber-600', bg: 'bg-amber-50' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`w-4.5 h-4.5 ${s.color}`} />
                </div>
              </div>
              <div className="text-2xl font-bold text-neutral-900 mb-0.5">{s.value}</div>
              <div className="text-xs text-neutral-500">{s.label}</div>
              <div className="text-xs text-neutral-400">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm mb-6">
          <div className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-neutral-200 bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))] focus:border-transparent"
                placeholder="Search by business name or sector..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-neutral-400 shrink-0" />
              <select
                className="text-sm rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]"
                value={bandFilter}
                onChange={(e) => setBandFilter(e.target.value as RiskBand | 'All')}
              >
                <option value="All">All Bands</option>
                {ALL_BANDS.map((b) => <option key={b} value={b}>{bandConfig[b].label}</option>)}
              </select>
              <select
                className="text-sm rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]"
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value as Sector | 'All')}
              >
                <option value="All">All Sectors</option>
                {ALL_SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-t border-neutral-100 bg-neutral-50">
                  {['Business', 'Sector', 'Health Score', 'Loan Eligibility', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-neutral-50 transition-colors group">
                    <td className="px-4 py-4">
                      <div className="font-medium text-neutral-900 text-sm">{m.businessName}</div>
                      <div className="text-xs text-neutral-400 mt-0.5">{m.udyamVintageMonths} months registered</div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-600 text-xs font-medium">
                        {m.sector}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <ScoreBadge score={m.score.score} band={m.score.band} />
                    </td>
                    <td className="px-4 py-4">
                      <span className={`font-semibold text-sm ${m.score.loanEligibilityEstimate > 0 ? 'text-teal-700' : 'text-neutral-400'}`}>
                        {m.score.loanEligibilityEstimate > 0 ? fmt(m.score.loanEligibilityEstimate) : '—'}
                      </span>
                      <div className="text-xs text-neutral-400">indicative</div>
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        href={`/msme/${m.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[hsl(var(--navy-700))] text-white text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all hover:bg-[hsl(var(--navy-600))]"
                      >
                        View Card
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-16 text-center text-neutral-400">
                <Search className="w-8 h-8 mx-auto mb-3 opacity-40" />
                <p className="text-sm">No MSMEs match your filters.</p>
              </div>
            )}
          </div>
          <div className="px-4 py-3 border-t border-neutral-100 bg-neutral-50 rounded-b-2xl">
            <p className="text-xs text-neutral-400">
              Showing {filtered.length} of {all.length} MSMEs · Synthetic dataset for demonstration
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
