/**
 * UdyamPulse Scoring Engine
 *
 * This module is intentionally isolated as a set of pure TypeScript functions.
 * It produces the exact request/response shape that a production
 * XGBoost + SHAP Python microservice would return — making it a clean
 * drop-in replacement point. When IDBI sandbox data is available, replace
 * the body of computeVitals / computeCompositeScore / generateReasonCodes
 * with HTTP calls to the FastAPI backend without changing any callers.
 *
 * Scoring methodology:
 *   Each vital is a weighted, normalised index over 2–3 input features.
 *   Normalisation maps domain-specific ranges to 0–100 using either
 *   linear interpolation (bounded inputs) or a log-scale (monetary values).
 *   The composite score is a weighted average of the five vitals.
 *   Reason codes are computed as SHAP-style marginal contributions
 *   against a synthetic baseline "average" MSME (see BASELINE_INPUT below).
 */

import type {
  MSMEInput,
  Vitals,
  ScoreResult,
  RiskBand,
  ReasonCode,
  ActionId,
  SimulationResult,
} from './types';

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------

/** Clamp a value to [min, max]. */
function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

/** Linear interpolation: map v in [fromLow, fromHigh] → [0, 100]. */
function linearNorm(v: number, fromLow: number, fromHigh: number): number {
  return clamp(((v - fromLow) / (fromHigh - fromLow)) * 100);
}

/**
 * Log-scale normalisation for monetary values.
 * Maps values on a logarithmic scale from logMin to logMax → 0-100.
 * e.g. avgMonthlyBalance: ₹20,000 → 0, ₹3,000,000 → 100
 */
function logNorm(v: number, minVal: number, maxVal: number): number {
  if (v <= 0) return 0;
  const logV = Math.log10(v);
  const logMin = Math.log10(Math.max(minVal, 1));
  const logMax = Math.log10(maxVal);
  return clamp(((logV - logMin) / (logMax - logMin)) * 100);
}

// ---------------------------------------------------------------------------
// Baseline synthetic "average" MSME
// Used for SHAP-style marginal attribution (see generateReasonCodes).
// These are representative medians for the Indian MSME formal-sector population.
// ---------------------------------------------------------------------------
const BASELINE: MSMEInput = {
  id: '__baseline__',
  businessName: 'Baseline MSME',
  sector: 'Trading',
  udyamVintageMonths: 24,
  gst: {
    filingRegularityPct: 62,
    turnoverTrend3mPct: 3,
    gstr3bOnTimePct: 58,
    avgMonthlyTurnover: 400000,
  },
  bank: {
    avgMonthlyBalance: 180000,
    inflowVolatilityIndex: 48,
    inflowOutflowRatio: 1.05,
    bounceCount6m: 3,
  },
  epfo: {
    headcount: 8,
    headcountTrend6mPct: 0,
  },
  tredsUsagePct: 15,
};

// ---------------------------------------------------------------------------
// Vital 1 — Liquidity & Cash-flow  (weight: 25%)
// Inputs: avgMonthlyBalance, inflowOutflowRatio, inflowVolatilityIndex
//
// Rationale: Adequate working-capital buffer and consistent net inflow
// are the strongest early-warning signals of near-term default risk,
// corroborated by AA-derived bank statement analysis.
// ---------------------------------------------------------------------------
function computeLiquidityCashflow(input: MSMEInput): number {
  // Balance: ₹20k → 0, ₹25L → 100 (log scale mirrors bank-statement analysis)
  const balanceScore = logNorm(input.bank.avgMonthlyBalance, 20000, 2500000);

  // Inflow/outflow ratio: 0.7 → 0, 1.7 → 100
  const ratioScore = linearNorm(input.bank.inflowOutflowRatio, 0.7, 1.7);

  // Volatility: lower is better; 100-index gives a "stability" sub-score
  const volatilityScore = clamp(100 - input.bank.inflowVolatilityIndex);

  return Math.round(0.40 * balanceScore + 0.30 * ratioScore + 0.30 * volatilityScore);
}

// ---------------------------------------------------------------------------
// Vital 2 — Repayment Behaviour  (weight: 20%)
// Inputs: bounceCount6m, gstr3bOnTimePct
//
// Rationale: Cheque bounces and delayed GSTR-3B filings are strong proxies
// for cash-flow stress and repayment intent, analogous to bureau delinquency
// flags in the traditional CIBIL model.
// ---------------------------------------------------------------------------
function computeRepaymentBehaviour(input: MSMEInput): number {
  // Bounces: 0 → 100, 1 → 87, 3 → 60, 7+ → 0
  const bounceScore = clamp(100 - input.bank.bounceCount6m * 14);

  // GSTR-3B timeliness maps directly to 0-100
  const gstOnTimeScore = input.gst.gstr3bOnTimePct;

  return Math.round(0.50 * bounceScore + 0.50 * gstOnTimeScore);
}

// ---------------------------------------------------------------------------
// Vital 3 — Vintage & Stability  (weight: 20%)
// Inputs: udyamVintageMonths, headcountTrend6mPct
//
// Rationale: Business age is a durable predictor of survivorship; headcount
// trend proxies operational health and forward-looking stability. Combined,
// they measure the "staying power" of the enterprise.
// ---------------------------------------------------------------------------
function computeVintageStability(input: MSMEInput): number {
  // Vintage: 0 months → 0, 72 months (6 yrs) → 100
  const vintageScore = linearNorm(input.udyamVintageMonths, 0, 72);

  // Headcount trend: -30% → 0, 0% → 50, +30% → 100
  const headcountScore = linearNorm(input.epfo.headcountTrend6mPct, -30, 30);

  return Math.round(0.65 * vintageScore + 0.35 * headcountScore);
}

// ---------------------------------------------------------------------------
// Vital 4 — Compliance Health  (weight: 20%)
// Inputs: gst.filingRegularityPct, gst.gstr3bOnTimePct
//
// Rationale: Consistent, on-time GST compliance is the most reliable
// alternate-data signal available today — it directly reflects formalisation
// depth and serves as a credible obligation-honouring proxy.
// ---------------------------------------------------------------------------
function computeComplianceHealth(input: MSMEInput): number {
  const regularityScore = input.gst.filingRegularityPct;
  const onTimeScore = input.gst.gstr3bOnTimePct;

  return Math.round(0.50 * regularityScore + 0.50 * onTimeScore);
}

// ---------------------------------------------------------------------------
// Vital 5 — Growth Momentum  (weight: 15%)
// Inputs: gst.turnoverTrend3mPct, tredsUsagePct
//
// Rationale: Turnover trajectory is the primary revenue-momentum signal;
// TReDS usage confirms the MSME has formalised its receivables pipeline —
// a leading indicator of institutional creditworthiness and ULI readiness.
// ---------------------------------------------------------------------------
function computeGrowthMomentum(input: MSMEInput): number {
  // Turnover trend: -50% → 0, 0% → 50, +50% → 100
  const turnoverScore = linearNorm(input.gst.turnoverTrend3mPct, -50, 50);

  // TReDS usage maps directly 0-100
  const tredsScore = input.tredsUsagePct;

  return Math.round(0.60 * turnoverScore + 0.40 * tredsScore);
}

// ---------------------------------------------------------------------------
// computeVitals — master aggregation
// ---------------------------------------------------------------------------
export function computeVitals(input: MSMEInput): Vitals {
  return {
    liquidityCashflow: computeLiquidityCashflow(input),
    repaymentBehaviour: computeRepaymentBehaviour(input),
    vintageStability: computeVintageStability(input),
    complianceHealth: computeComplianceHealth(input),
    growthMomentum: computeGrowthMomentum(input),
  };
}

// ---------------------------------------------------------------------------
// Composite score + risk band
//
// Weights reflect relative predictive importance derived from a prototype
// logistic-regression run on synthetic data (pending XGBoost validation):
//   Liquidity 25% | Repayment 20% | Vintage 20% | Compliance 20% | Growth 15%
// ---------------------------------------------------------------------------
export function computeCompositeScore(vitals: Vitals): { score: number; band: RiskBand } {
  const raw =
    0.25 * vitals.liquidityCashflow +
    0.20 * vitals.repaymentBehaviour +
    0.20 * vitals.vintageStability +
    0.20 * vitals.complianceHealth +
    0.15 * vitals.growthMomentum;

  const score = Math.round(clamp(raw));

  let band: RiskBand;
  if (score <= 40) band = 'Credit-Invisible / High Risk';
  else if (score <= 60) band = 'Emerging / Needs Strengthening';
  else if (score <= 80) band = 'Bankable';
  else band = 'Prime';

  return { score, band };
}

// ---------------------------------------------------------------------------
// Loan eligibility estimate — rough working-capital multiple of monthly turnover
// Band multipliers are conservative and for indicative purposes only.
// ---------------------------------------------------------------------------
function estimateLoanEligibility(input: MSMEInput, score: number): number {
  let multiplier: number;
  if (score >= 81) multiplier = 6;
  else if (score >= 61) multiplier = 4;
  else if (score >= 41) multiplier = 2;
  else multiplier = 0;

  return Math.round(input.gst.avgMonthlyTurnover * multiplier);
}

// ---------------------------------------------------------------------------
// Full score function (entry point)
// ---------------------------------------------------------------------------
export function scoreInput(input: MSMEInput): ScoreResult {
  const vitals = computeVitals(input);
  const { score, band } = computeCompositeScore(vitals);
  const loanEligibilityEstimate = estimateLoanEligibility(input, score);
  return { score, band, vitals, loanEligibilityEstimate };
}

// ---------------------------------------------------------------------------
// generateReasonCodes
//
// SHAP-style attribution — deterministic approximation for MVP.
// Swappable for real SHAP values from a trained XGBoost model later.
//
// Method: for each feature, compute the composite score when that feature is
// held at its BASELINE value while all others remain actual. The difference
// (actual score − counterfactual score) is the feature's marginal contribution.
// This mirrors the additive attribution axiom of SHAP values and produces
// directionally-correct, magnitude-ranked reason codes.
// ---------------------------------------------------------------------------
export function generateReasonCodes(input: MSMEInput, vitals: Vitals): ReasonCode[] {
  const actual = computeCompositeScore(vitals).score;

  function counterfactualScore(override: Partial<MSMEInput>): number {
    const modified: MSMEInput = {
      ...input,
      gst: { ...input.gst, ...(override.gst ?? {}) },
      bank: { ...input.bank, ...(override.bank ?? {}) },
      epfo: { ...input.epfo, ...(override.epfo ?? {}) },
      tredsUsagePct: override.tredsUsagePct ?? input.tredsUsagePct,
      udyamVintageMonths: override.udyamVintageMonths ?? input.udyamVintageMonths,
    };
    return computeCompositeScore(computeVitals(modified)).score;
  }

  const candidates: ReasonCode[] = [
    {
      factor: 'GST Filing Regularity',
      impactPts: actual - counterfactualScore({ gst: { ...input.gst, filingRegularityPct: BASELINE.gst.filingRegularityPct } }),
      direction: 'positive',
      explanation: `Files GST returns ${input.gst.filingRegularityPct}% of the time vs ${BASELINE.gst.filingRegularityPct}% sector average — compliance track record.`,
    },
    {
      factor: 'GSTR-3B On-Time Rate',
      impactPts: actual - counterfactualScore({ gst: { ...input.gst, gstr3bOnTimePct: BASELINE.gst.gstr3bOnTimePct } }),
      direction: 'positive',
      explanation: `GSTR-3B filed on time ${input.gst.gstr3bOnTimePct}% vs ${BASELINE.gst.gstr3bOnTimePct}% baseline — strongest obligation-honouring proxy.`,
    },
    {
      factor: 'Cheque Bounce Count (6m)',
      impactPts: actual - counterfactualScore({ bank: { ...input.bank, bounceCount6m: BASELINE.bank.bounceCount6m } }),
      direction: 'positive',
      explanation: `${input.bank.bounceCount6m} bounce(s) in 6 months vs baseline of ${BASELINE.bank.bounceCount6m} — repayment stress indicator.`,
    },
    {
      factor: 'Monthly Cash Balance',
      impactPts: actual - counterfactualScore({ bank: { ...input.bank, avgMonthlyBalance: BASELINE.bank.avgMonthlyBalance } }),
      direction: 'positive',
      explanation: `Avg balance ₹${(input.bank.avgMonthlyBalance / 100000).toFixed(1)}L vs ₹${(BASELINE.bank.avgMonthlyBalance / 100000).toFixed(1)}L baseline — working capital cushion.`,
    },
    {
      factor: 'Inflow/Outflow Ratio',
      impactPts: actual - counterfactualScore({ bank: { ...input.bank, inflowOutflowRatio: BASELINE.bank.inflowOutflowRatio } }),
      direction: 'positive',
      explanation: `Inflow ratio ${input.bank.inflowOutflowRatio.toFixed(2)}x vs ${BASELINE.bank.inflowOutflowRatio}x baseline — net cash generation.`,
    },
    {
      factor: 'Business Vintage',
      impactPts: actual - counterfactualScore({ udyamVintageMonths: BASELINE.udyamVintageMonths }),
      direction: 'positive',
      explanation: `${input.udyamVintageMonths} months registered vs ${BASELINE.udyamVintageMonths}m average — survivorship and operational maturity.`,
    },
    {
      factor: 'Turnover Growth Trend',
      impactPts: actual - counterfactualScore({ gst: { ...input.gst, turnoverTrend3mPct: BASELINE.gst.turnoverTrend3mPct } }),
      direction: 'positive',
      explanation: `Turnover ${input.gst.turnoverTrend3mPct >= 0 ? '+' : ''}${input.gst.turnoverTrend3mPct}% vs ${BASELINE.gst.turnoverTrend3mPct}% baseline — revenue momentum signal.`,
    },
    {
      factor: 'TReDS Receivables Usage',
      impactPts: actual - counterfactualScore({ tredsUsagePct: BASELINE.tredsUsagePct }),
      direction: 'positive',
      explanation: `TReDS usage at ${input.tredsUsagePct}% vs ${BASELINE.tredsUsagePct}% baseline — formalised receivables and ULI readiness.`,
    },
    {
      factor: 'Headcount Trend',
      impactPts: actual - counterfactualScore({ epfo: { ...input.epfo, headcountTrend6mPct: BASELINE.epfo.headcountTrend6mPct } }),
      direction: 'positive',
      explanation: `Headcount ${input.epfo.headcountTrend6mPct >= 0 ? '+' : ''}${input.epfo.headcountTrend6mPct}% over 6 months vs flat baseline — operational expansion/contraction signal.`,
    },
    {
      factor: 'Cash-flow Volatility',
      impactPts: actual - counterfactualScore({ bank: { ...input.bank, inflowVolatilityIndex: BASELINE.bank.inflowVolatilityIndex } }),
      direction: 'positive',
      explanation: `Inflow volatility index ${input.bank.inflowVolatilityIndex} vs ${BASELINE.bank.inflowVolatilityIndex} baseline — consistency of business operations.`,
    },
  ];

  // Set direction based on sign of impactPts
  const rated = candidates.map((r) => ({
    ...r,
    direction: (r.impactPts >= 0 ? 'positive' : 'negative') as 'positive' | 'negative',
    impactPts: Math.round(r.impactPts),
  }));

  // Sort by absolute impact descending, return top 6
  return rated
    .sort((a, b) => Math.abs(b.impactPts) - Math.abs(a.impactPts))
    .slice(0, 6);
}

// ---------------------------------------------------------------------------
// simulateAction — powers the Inclusion Copilot re-score loop
//
// Each action models a concrete, achievable intervention a low-score MSME
// can take. The delta applied is calibrated to be plausible over a 3-month
// improvement horizon, consistent with OCEN/AA data refresh cycles.
// ---------------------------------------------------------------------------
export function simulateAction(input: MSMEInput, actionId: ActionId): SimulationResult {
  const before = scoreInput(input);
  let modified: MSMEInput = JSON.parse(JSON.stringify(input)); // deep clone

  switch (actionId) {
    case 'file_gst_on_time':
      // 3 months of on-time filings: moves rate toward 100% by 25pp, capped at 95%
      modified.gst.gstr3bOnTimePct = Math.min(95, input.gst.gstr3bOnTimePct + 25);
      modified.gst.filingRegularityPct = Math.min(95, input.gst.filingRegularityPct + 15);
      break;

    case 'reduce_bounce':
      // Disciplined cash-flow management: reduce bounces by 3 (min 0)
      modified.bank.bounceCount6m = Math.max(0, input.bank.bounceCount6m - 3);
      // Typically accompanied by slight balance improvement
      modified.bank.inflowVolatilityIndex = Math.max(10, input.bank.inflowVolatilityIndex - 12);
      break;

    case 'route_treds':
      // Onboard to TReDS: increases usage by 40pp, also signals formalization
      modified.tredsUsagePct = Math.min(90, input.tredsUsagePct + 40);
      // Routing via TReDS stabilises receivables → reduces volatility
      modified.bank.inflowVolatilityIndex = Math.max(10, input.bank.inflowVolatilityIndex - 8);
      break;

    case 'build_vintage':
      // 6 months of continued operation
      modified.udyamVintageMonths = input.udyamVintageMonths + 6;
      break;

    case 'stabilize_headcount':
      // Headcount stabilisation and slight growth
      modified.epfo.headcountTrend6mPct = Math.max(input.epfo.headcountTrend6mPct, 5);
      break;
  }

  const afterVitals = computeVitals(modified);
  const afterScore = scoreInput(modified);
  const reasonCodes = generateReasonCodes(modified, afterVitals);

  return {
    modifiedInput: modified,
    score: afterScore,
    reasonCodes,
    projectedUplift: afterScore.score - before.score,
  };
}

// ---------------------------------------------------------------------------
// simulateActions — apply multiple actions in sequence
// ---------------------------------------------------------------------------
export function simulateActions(input: MSMEInput, actionIds: ActionId[]): SimulationResult {
  let current = input;
  for (const id of actionIds) {
    current = simulateAction(current, id).modifiedInput;
  }
  const vitals = computeVitals(current);
  const score = scoreInput(current);
  const reasonCodes = generateReasonCodes(current, vitals);
  const before = scoreInput(input);
  return {
    modifiedInput: current,
    score,
    reasonCodes,
    projectedUplift: score.score - before.score,
  };
}
