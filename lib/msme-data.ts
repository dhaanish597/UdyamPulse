import msmes from '@/data/synthetic-msmes.json';
import { scoreInput, generateReasonCodes, computeVitals } from '@/lib/scoring-engine';
import type { MSMEInput, ScoredMSME } from '@/lib/types';

export function getAllScoredMSMEs(): ScoredMSME[] {
  return (msmes as MSMEInput[]).map((m) => {
    const vitals = computeVitals(m);
    const score = scoreInput(m);
    const reasonCodes = generateReasonCodes(m, vitals);
    return { ...m, score, reasonCodes };
  });
}

export function getScoredMSMEById(id: string): ScoredMSME | undefined {
  return getAllScoredMSMEs().find((m) => m.id === id);
}
