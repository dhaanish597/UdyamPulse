import { NextRequest, NextResponse } from 'next/server';
import { scoreInput, computeVitals, generateReasonCodes } from '@/lib/scoring-engine';
import type { MSMEInput } from '@/lib/types';

/**
 * POST /api/score
 *
 * Request body: MSMEInput (JSON)
 * Response: { score, band, vitals, loanEligibilityEstimate, reasonCodes }
 *
 * This endpoint's request/response contract is intentionally identical
 * to what a production FastAPI + XGBoost + SHAP microservice would return.
 * Swapping implementations requires only changing the fetch target URL.
 */
export async function POST(req: NextRequest) {
  try {
    const body: MSMEInput = await req.json();

    // Basic validation at the API boundary
    if (!body.businessName || !body.sector) {
      return NextResponse.json({ error: 'businessName and sector are required' }, { status: 400 });
    }

    const vitals = computeVitals(body);
    const scoreResult = scoreInput(body);
    const reasonCodes = generateReasonCodes(body, vitals);

    return NextResponse.json({
      ...scoreResult,
      reasonCodes,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
