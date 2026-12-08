import type { Conflict, TapEvent } from '@/data/types';

export interface SyncPlan {
  ordered: TapEvent[]; // every queued event in time order (incl. duplicates, for the animation)
  kept: TapEvent[];
  duplicates: TapEvent[];
  conflicts: Conflict[];
}

/** Server-side reconciliation: dedupe on (event ID + device ID + timestamp), merge in time order, flag double entries */
export function planSync(queue: TapEvent[]): SyncPlan {
  const ordered = [...queue].sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
  const seen = new Set<string>();
  const kept: TapEvent[] = [];
  const duplicates: TapEvent[] = [];
  for (const e of ordered) {
    const key = `${e.id}|${e.deviceId}|${e.ts}`;
    if (seen.has(key)) duplicates.push(e);
    else {
      seen.add(key);
      kept.push(e);
    }
  }
  const lastIn = new Map<string, TapEvent>();
  const conflicts: Conflict[] = [];
  for (const e of kept) {
    if (e.result === 'denied') continue;
    if (e.direction === 'in') {
      const prev = lastIn.get(e.workerId);
      if (prev) conflicts.push({ id: `C-${e.id.slice(-6)}`, workerId: e.workerId, kind: 'doubleEntry', events: [prev, e], ts: e.ts, resolved: false });
      lastIn.set(e.workerId, e);
    } else lastIn.delete(e.workerId);
  }
  return { ordered, kept, duplicates, conflicts };
}
