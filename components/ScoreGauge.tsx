'use client';
import { useEffect, useRef, useState } from 'react';
import type { ScoreResult, Vitals } from '@/lib/types';

const VITALS_META = [
  { key: 'liquidityCashflow' as keyof Vitals, label: 'Liquidity & Cash-flow', shortLabel: 'Liquidity' },
  { key: 'repaymentBehaviour' as keyof Vitals, label: 'Repayment Behaviour', shortLabel: 'Repayment' },
  { key: 'vintageStability' as keyof Vitals, label: 'Vintage & Stability', shortLabel: 'Vintage' },
  { key: 'complianceHealth' as keyof Vitals, label: 'Compliance Health', shortLabel: 'Compliance' },
  { key: 'growthMomentum' as keyof Vitals, label: 'Growth Momentum', shortLabel: 'Growth' },
];

function bandColor(band: string): string {
  if (band === 'Prime') return '#0d9488';
  if (band === 'Bankable') return '#2563eb';
  if (band === 'Emerging / Needs Strengthening') return '#d97706';
  return '#dc2626';
}

function vitalColor(score: number): string {
  if (score >= 75) return '#0d9488';
  if (score >= 55) return '#2563eb';
  if (score >= 35) return '#d97706';
  return '#dc2626';
}

interface Props {
  score: ScoreResult;
  targetScore?: ScoreResult;
  animate?: boolean;
}

export default function ScoreGauge({ score, targetScore, animate = false }: Props) {
  const [displayScore, setDisplayScore] = useState(animate ? score.score : (targetScore?.score ?? score.score));
  const [vitals, setVitals] = useState<Vitals>(animate ? score.vitals : (targetScore?.vitals ?? score.vitals));
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (!animate || !targetScore) return;

    const from = score.score;
    const to = targetScore!.score;
    const duration = 1400;
    const start = performance.now();

    function tick(now: number) {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - t, 3);
      const current = Math.round(from + (to - from) * ease);
      setDisplayScore(current);

      // Interpolate vitals
      const newVitals = {} as Vitals;
      for (const { key } of VITALS_META) {
        const fromV = score.vitals[key];
        const toV = targetScore!.vitals[key];
        newVitals[key] = Math.round(fromV + (toV - fromV) * ease);
      }
      setVitals(newVitals);

      if (t < 1) {
        animRef.current = requestAnimationFrame(tick);
      }
    }
    animRef.current = requestAnimationFrame(tick);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [animate, score, targetScore]);

  const activeScore = animate ? displayScore : (targetScore?.score ?? score.score);
  const activeVitals = animate ? vitals : (targetScore?.vitals ?? score.vitals);
  const activeBand = animate
    ? (activeScore >= 81 ? 'Prime' : activeScore >= 61 ? 'Bankable' : activeScore >= 41 ? 'Emerging / Needs Strengthening' : 'Credit-Invisible / High Risk')
    : (targetScore?.band ?? score.band);

  // SVG gauge params
  const R = 80;
  const CX = 100;
  const CY = 100;
  const startAngle = -210;
  const endAngle = 30;
  const totalAngle = endAngle - startAngle; // 240deg
  const circumference = 2 * Math.PI * R;
  const arcLength = (totalAngle / 360) * circumference;
  const scoreAngle = (activeScore / 100) * totalAngle;
  const fillLength = (scoreAngle / 360) * circumference;
  const gapLength = circumference - arcLength;
  const color = bandColor(activeBand);

  function polarToCartesian(angle: number) {
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x: CX + R * Math.cos(rad), y: CY + R * Math.sin(rad) };
  }
  const s = polarToCartesian(startAngle);
  const e = polarToCartesian(endAngle);
  const largeArc = totalAngle > 180 ? 1 : 0;

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      {/* Gauge */}
      <div className="relative">
        <svg viewBox="0 0 200 200" width="220" height="220" className="drop-shadow-sm">
          {/* Background arc */}
          <path
            d={`M ${s.x} ${s.y} A ${R} ${R} 0 ${largeArc} 1 ${e.x} ${e.y}`}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Score arc */}
          <path
            d={`M ${s.x} ${s.y} A ${R} ${R} 0 ${largeArc} 1 ${e.x} ${e.y}`}
            fill="none"
            stroke={color}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${gapLength}`}
            strokeDashoffset={arcLength - fillLength}
            style={{ transition: animate ? undefined : 'none' }}
          />
          {/* Center text */}
          <text x={CX} y={CY - 8} textAnchor="middle" className="font-bold" fontSize="36" fontWeight="700" fill={color}>
            {activeScore}
          </text>
          <text x={CX} y={CY + 12} textAnchor="middle" fontSize="10" fill="#6b7280" fontWeight="500">
            / 100
          </text>
          <text x={CX} y={CY + 28} textAnchor="middle" fontSize="9" fill="#9ca3af">
            Health Score
          </text>
        </svg>
        {/* Band pill */}
        <div
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-white text-xs font-bold whitespace-nowrap shadow"
          style={{ backgroundColor: color }}
        >
          {activeBand === 'Emerging / Needs Strengthening' ? 'Emerging' : activeBand === 'Credit-Invisible / High Risk' ? 'High Risk' : activeBand}
        </div>
      </div>

      {/* Vitals */}
      <div className="w-full space-y-3">
        {VITALS_META.map(({ key, label }) => {
          const val = activeVitals[key];
          const color = vitalColor(val);
          return (
            <div key={key}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium text-neutral-700">{label}</span>
                <span className="text-sm font-bold" style={{ color }}>{val}</span>
              </div>
              <div className="h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${val}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
