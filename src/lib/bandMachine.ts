import type { BandAction, BandState } from '@/data/types';

/** The wristband lifecycle as an explicit finite-state machine */
export const TRANSITIONS: Record<BandState, Partial<Record<BandAction, BandState>>> = {
  stock: { issue: 'active' },
  active: { block: 'blocked', replace: 'blocked', retire: 'retired' },
  blocked: { unblock: 'active', replace: 'blocked', retire: 'retired' },
  retired: {},
};

export const ACTIONS: BandAction[] = ['issue', 'block', 'unblock', 'replace', 'retire'];

export function nextState(state: BandState, action: BandAction): BandState | null {
  return TRANSITIONS[state][action] ?? null;
}
export function allowed(state: BandState): BandAction[] {
  return ACTIONS.filter((a) => nextState(state, a) !== null);
}
