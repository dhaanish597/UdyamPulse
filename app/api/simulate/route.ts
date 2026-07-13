import { NextRequest, NextResponse } from 'next/server';
import { simulateActions } from '@/lib/scoring-engine';
import type { MSMEInput, ActionId } from '@/lib/types';

/**
 * POST /api/simulate
 *
 * Request body: { input: MSMEInput, actionIds: ActionId[] }
 * Response: SimulationResult — { modifiedInput, score, reasonCodes, projectedUplift }
 *
 * Powers the Inclusion Copilot re-score loop.
 * Contract is designed to match a production FastAPI /simulate endpoint.
 */
export async function POST(req: NextRequest) {
  try {
    const body: { input: MSMEInput; actionIds: ActionId[] } = await req.json();

    if (!body.input || !Array.isArray(body.actionIds)) {
      return NextResponse.json({ error: 'input and actionIds are required' }, { status: 400 });
    }

    const result = simulateActions(body.input, body.actionIds);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
