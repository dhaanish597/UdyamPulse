import type { MSMEInput } from './types';

/**
 * Bridges a custom (non-seeded) MSME's input between /score/new and the
 * Inclusion Copilot page. There's no database in this MVP, so the input
 * is held in sessionStorage under the reserved id 'custom' and re-read
 * by the copilot route.
 */
const STORAGE_KEY = 'udyampulse:custom-msme';
export const CUSTOM_MSME_ID = 'custom';

export function saveCustomMsmeInput(input: MSMEInput) {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...input, id: CUSTOM_MSME_ID }));
}

export function loadCustomMsmeInput(): MSMEInput | null {
  if (typeof window === 'undefined') return null;
  const raw = window.sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as MSMEInput;
  } catch {
    return null;
  }
}
