export type Sector =
  | 'Manufacturing'
  | 'Trading'
  | 'Services'
  | 'Textiles'
  | 'Food Processing'
  | 'Auto Components'
  | 'Handicrafts';

export interface MSMEInput {
  id: string;
  businessName: string;
  sector: Sector;
  udyamVintageMonths: number;
  gst: {
    filingRegularityPct: number;   // 0-100
    turnoverTrend3mPct: number;    // -100 to 100
    gstr3bOnTimePct: number;       // 0-100
    avgMonthlyTurnover: number;    // INR
  };
  bank: {
    avgMonthlyBalance: number;     // INR
    inflowVolatilityIndex: number; // 0-100, lower = better
    inflowOutflowRatio: number;    // >1 = net positive
    bounceCount6m: number;         // integer
  };
  epfo: {
    headcount: number;
    headcountTrend6mPct: number;   // % change
  };
  tredsUsagePct: number;           // 0-100
}

export interface Vitals {
  liquidityCashflow: number;    // 0-100
  repaymentBehaviour: number;  // 0-100
  vintageStability: number;    // 0-100
  complianceHealth: number;    // 0-100
  growthMomentum: number;      // 0-100
}

export type RiskBand =
  | 'Credit-Invisible / High Risk'
  | 'Emerging / Needs Strengthening'
  | 'Bankable'
  | 'Prime';

export interface ScoreResult {
  score: number;
  band: RiskBand;
  vitals: Vitals;
  loanEligibilityEstimate: number; // INR
}

export interface ReasonCode {
  factor: string;
  direction: 'positive' | 'negative';
  impactPts: number;
  explanation: string;
}

export type ActionId =
  | 'file_gst_on_time'
  | 'reduce_bounce'
  | 'route_treds'
  | 'build_vintage'
  | 'stabilize_headcount';

export interface ActionDef {
  id: ActionId;
  label: string;
  description: string;
}

export interface SimulationResult {
  modifiedInput: MSMEInput;
  score: ScoreResult;
  reasonCodes: ReasonCode[];
  projectedUplift: number;
}

export interface ScoredMSME extends MSMEInput {
  score: ScoreResult;
  reasonCodes: ReasonCode[];
}
