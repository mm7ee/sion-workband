import { useMemo } from 'react';
import { create } from 'zustand';
import { DAY, DEVICES, SEED, TODAY, mobileDevice, siteById, workerById, type Scenario } from '@/data/generate';
import { liveRng } from '@/data/rng';
import type {
  Alert, AuditEntry, Band, BandAction, Conflict, Lang, Level, Location, ReasonCode, RoleId, SiteId, SyncReport, TapEvent, Worker,
} from '@/data/types';
import { ulid } from '@/data/ulid';
import { nextState } from '@/lib/bandMachine';
import { CONTRACTOR_SELF, ROLE_PERSON, access } from '@/lib/permissions';
import { planSync, type SyncPlan } from '@/lib/sync';

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'ok' | 'warn' | 'err';
}

export interface LastTap {
  event: TapEvent;
  nonce: number;
}

export interface BandRequest {
  id: string;
  bandId: string;
  action: BandAction;
  reason: ReasonCode;
  ts: number;
}

interface State {
  role: RoleId;
  lang: Lang;
  siteId: SiteId;
  muted: boolean;
  offline: boolean;
  lastSyncAt: number;
  workers: Worker[];
  bands: Record<string, Band>;
  presence: Record<string, Location>;
  events: TapEvent[];
  queue: TapEvent[];
  syncPlan: SyncPlan | null;
  syncReport: SyncReport | null;
  conflicts: Conflict[];
  audit: AuditEntry[];
  requests: BandRequest[];
  alerts: Alert[];
  deniedSession: Record<SiteId, number>;
  lastTap: LastTap | null;
  tapRequest: { workerId: string; nonce: number } | null;
  scenario: Scenario;
  selectedWorkerId: string | null;
  selectedBandId: string | null;
  levelFilter: Level | null;
  toasts: Toast[];
  paletteOpen: boolean;
  shortcutsOpen: boolean;
  permissionsOpen: boolean;
  tick: number;

  setRole: (r: RoleId) => void;
  setLang: (l: Lang) => void;
  setSite: (s: SiteId) => void;
  setMuted: (m: boolean) => void;
  setScenario: (s: Scenario) => void;
  selectWorker: (id: string | null) => void;
  selectBand: (id: string | null) => void;
  setLevelFilter: (l: Level | null) => void;
  setPalette: (o: boolean) => void;
  setShortcuts: (o: boolean) => void;
  setPermissions: (o: boolean) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (id: number) => void;

  tap: (workerId: string, opts?: { deviceId?: string; direction?: 'in' | 'out'; level?: Level; ts?: number; silentFeed?: boolean }) => TapEvent;
  requestTap: (workerId?: string) => void;
  enqueueRaw: (e: TapEvent) => void;
  setOffline: (o: boolean) => void;
  beginSync: () => SyncPlan;
  commitSync: () => SyncReport;
  resolveConflict: (id: string) => void;
  bandAction: (bandId: string, action: BandAction, reason: ReasonCode) => { ok: boolean; newBandId?: string };
  ambientTick: () => void;
  pushAlert: (a: Omit<Alert, 'id' | 'ts'>) => void;
}

let toastSeq = 0;
const bandsInit: Record<string, Band> = Object.fromEntries(SEED.bands.map((b) => [b.id, b]));

const seedAudit: AuditEntry[] = SEED.bands
  .filter((b) => b.state === 'blocked')
  .map((b) => ({
    id: ulid(b.changedAt, liveRng.float.bind(liveRng)),
    ts: b.changedAt,
    who: ROLE_PERSON.supervisor.name,
    role: 'supervisor' as RoleId,
    action: 'block' as BandAction,
    bandId: b.id,
    workerId: b.workerId,
    reason: 'lost' as ReasonCode,
    siteId: b.siteId,
  }));

const seedAlerts: Alert[] = [
  { id: 'a1', ts: Date.now() - 42 * 60_000, kind: 'medicalExpiry', workerId: 'W-ZM-005', days: 7, channel: 'chat' },
  { id: 'a2', ts: Date.now() - 18 * 60_000, kind: 'licenceExpiry', workerId: SEED.scenarioWorkers.ZA.licence, days: 6, channel: 'sms' },
];

export const useApp = create<State>((set, get) => ({
  role: 'admin',
  lang: 'en',
  siteId: 'ZA',
  muted: true,
  offline: false,
  lastSyncAt: Date.now() - 4 * 60_000,
  workers: SEED.workers,
  bands: bandsInit,
  presence: SEED.presence,
  events: SEED.history,
  queue: [],
  syncPlan: null,
  syncReport: null,
  conflicts: [],
  audit: seedAudit,
  requests: [],
  alerts: seedAlerts,
  deniedSession: { ZA: 0, CD: 0, ZM: 0 },
  lastTap: null,
  tapRequest: null,
  scenario: 'valid',
  selectedWorkerId: null,
  selectedBandId: SEED.scenarioWorkers.ZA.valid ? workerById(SEED.scenarioWorkers.ZA.valid)?.bandId ?? null : null,
  levelFilter: null,
  toasts: [],
  paletteOpen: false,
  shortcutsOpen: false,
  permissionsOpen: false,
  tick: 0,

  setRole: (role) => set({ role }),
  setLang: (lang) => set({ lang }),
  setSite: (siteId) => {
    const w = workerById(SEED.scenarioWorkers[siteId].valid);
    set({ siteId, levelFilter: null, selectedBandId: w?.bandId ?? null });
  },
  setMuted: (muted) => set({ muted }),
  setScenario: (scenario) => set({ scenario }),
  selectWorker: (selectedWorkerId) => set({ selectedWorkerId }),
  selectBand: (selectedBandId) => set({ selectedBandId }),
  setLevelFilter: (levelFilter) => set({ levelFilter }),
  setPalette: (paletteOpen) => set({ paletteOpen }),
  setShortcuts: (shortcutsOpen) => set({ shortcutsOpen }),
  setPermissions: (permissionsOpen) => set({ permissionsOpen }),
  toast: (text, tone = 'info') => {
    const id = ++toastSeq;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
    window.setTimeout(() => get().dismissToast(id), 3200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  tap: (workerId, opts = {}) => {
    const s = get();
    const w = s.workers.find((x) => x.id === workerId)!;
    const band = s.bands[w.bandId];
    const ts = opts.ts ?? Date.now();
    const direction = opts.direction ?? 'in';
    let result: TapEvent['result'] = 'granted';
    let reason: TapEvent['reason'];
    if (!band || band.state !== 'active') {
      result = 'denied';
      reason = 'blocked';
    } else if (w.medicalDays < 0 || !w.medicalFit) {
      result = 'denied';
      reason = 'medical';
    } else if (w.inductionDays < 0) {
      result = 'denied';
      reason = 'induction';
    } else if (w.licenceDays <= 30) {
      result = 'warning';
      reason = 'licenceSoon';
    }
    const level: Level = opts.level ?? (w.accessLevel === 'surface' ? 'surface' : w.accessLevel);
    const event: TapEvent = {
      id: ulid(ts),
      deviceId: opts.deviceId ?? DEVICES[w.siteId][1],
      ts,
      workerId: w.id,
      bandId: w.bandId,
      siteId: w.siteId,
      direction,
      result,
      reason,
      level,
      offline: s.offline,
    };
    const presence = { ...s.presence };
    if (result !== 'denied') presence[w.id] = direction === 'in' ? level : 'off';
    const patch: Partial<State> = { presence };
    if (s.offline) patch.queue = [...s.queue, event];
    else patch.events = [event, ...s.events].slice(0, 80);
    if (!opts.silentFeed) patch.lastTap = { event, nonce: (s.lastTap?.nonce ?? 0) + 1 };
    if (result === 'denied') {
      patch.deniedSession = { ...s.deniedSession, [w.siteId]: s.deniedSession[w.siteId] + 1 };
      patch.alerts = [{ id: ulid(), ts, kind: reason === 'blocked' ? 'blocked' : 'denied', workerId: w.id, channel: 'chat' } as Alert, ...s.alerts].slice(0, 30);
    } else if (result === 'warning') {
      patch.alerts = [{ id: ulid(), ts, kind: 'licenceExpiry', workerId: w.id, days: w.licenceDays, channel: 'sms' } as Alert, ...s.alerts].slice(0, 30);
    }
    set(patch);
    return event;
  },

  requestTap: (workerId) => {
    const s = get();
    const id = workerId ?? SEED.scenarioWorkers[s.siteId][s.scenario];
    set({ tapRequest: { workerId: id, nonce: (s.tapRequest?.nonce ?? 0) + 1 } });
  },

  enqueueRaw: (e) => set((s) => ({ queue: [...s.queue, e] })),

  setOffline: (offline) => {
    if (offline === get().offline) return;
    if (offline) set({ offline: true, lastSyncAt: Date.now(), syncReport: null });
    else set({ offline: false });
  },

  beginSync: () => {
    const plan = planSync(get().queue);
    set({ syncPlan: plan });
    return plan;
  },

  commitSync: () => {
    const s = get();
    const plan = s.syncPlan ?? planSync(s.queue);
    const synced = plan.kept.map((e) => ({ ...e }));
    const events = [...synced.reverse(), ...s.events].sort((a, b) => b.ts - a.ts).slice(0, 80);
    const report: SyncReport = { synced: plan.kept.length, duplicates: plan.duplicates.length, conflicts: plan.conflicts.length, at: Date.now() };
    const conflictAlerts: Alert[] = plan.conflicts.map((c) => ({ id: ulid(), ts: Date.now(), kind: 'conflict', workerId: c.workerId, channel: 'chat' }));
    set({
      events,
      queue: [],
      syncPlan: null,
      syncReport: report,
      conflicts: [...plan.conflicts, ...s.conflicts],
      lastSyncAt: Date.now(),
      alerts: [...conflictAlerts, ...s.alerts].slice(0, 30),
    });
    return report;
  },

  resolveConflict: (id) => set((s) => ({ conflicts: s.conflicts.map((c) => (c.id === id ? { ...c, resolved: true } : c)) })),

  bandAction: (bandId, action, reason) => {
    const s = get();
    const band = s.bands[bandId];
    if (!band) return { ok: false };
    const level = access(s.role, 'bands');
    const who = ROLE_PERSON[s.role].name;
    if (level === 'no') return { ok: false };
    if (level === 'request') {
      const req: BandRequest = { id: ulid(), bandId, action, reason, ts: Date.now() };
      set({
        requests: [req, ...s.requests],
        audit: [{ id: req.id, ts: req.ts, who, role: s.role, action: 'request', bandId, workerId: band.workerId, reason, siteId: band.siteId }, ...s.audit],
      });
      return { ok: true };
    }
    const to = nextState(band.state, action);
    if (!to) return { ok: false };
    const now = Date.now();
    const bands = { ...s.bands };
    let workers = s.workers;
    let newBandId: string | undefined;
    if (action === 'issue') {
      // issue to a worker who currently has no usable band at this site, or a new starter
      const candidate = s.workers.find((w) => w.siteId === band.siteId && bands[w.bandId]?.state === 'retired');
      bands[bandId] = { ...band, state: to, reason, changedAt: now, workerId: candidate?.id ?? band.workerId };
      if (candidate) workers = s.workers.map((w) => (w.id === candidate.id ? { ...w, bandId } : w));
    } else if (action === 'replace') {
      bands[bandId] = { ...band, state: 'blocked', reason, changedAt: now };
      const fresh = Object.values(bands).find((b) => b.siteId === band.siteId && b.state === 'stock');
      if (fresh && band.workerId) {
        newBandId = fresh.id;
        bands[fresh.id] = { ...fresh, state: 'active', workerId: band.workerId, reason: 'new', changedAt: now };
        workers = s.workers.map((w) => (w.id === band.workerId ? { ...w, bandId: fresh.id } : w));
      }
    } else {
      bands[bandId] = { ...band, state: to, reason, changedAt: now, workerId: action === 'retire' ? band.workerId : band.workerId };
    }
    const entry: AuditEntry = { id: ulid(now), ts: now, who, role: s.role, action, bandId, newBandId, workerId: bands[bandId].workerId, reason, siteId: band.siteId };
    set({ bands, workers, audit: [entry, ...s.audit], selectedBandId: newBandId ?? bandId });
    return { ok: true, newBandId };
  },

  ambientTick: () => {
    const s = get();
    if (s.offline) return;
    const r = liveRng;
    const presence = { ...s.presence };
    const site = s.siteId;
    const pool = s.workers.filter((w) => w.siteId === site && s.bands[w.bandId]?.state === 'active' && w.medicalDays >= 0 && w.inductionDays >= 0);
    const moves = r.int(2, 5);
    const newEvents: TapEvent[] = [];
    for (let i = 0; i < moves; i++) {
      const w = r.pick(pool);
      const cur = presence[w.id] ?? 'off';
      const levels: Level[] = ['surface', 'L1', 'L2', 'L3', 'L4'];
      const allowed = levels.slice(0, levels.indexOf(w.accessLevel) + 1);
      let to: Location;
      if (cur === 'off') to = 'surface';
      else if (r.chance(0.18)) to = 'off';
      else to = r.pick(allowed);
      presence[w.id] = to;
      if ((cur === 'off' || to === 'off') && newEvents.length < 1 && r.chance(0.7)) {
        const ts = Date.now() - r.int(0, 1500);
        newEvents.push({ id: ulid(ts), deviceId: r.pick(DEVICES[site].filter((d) => d !== DEVICES[site][1])), ts, workerId: w.id, bandId: w.bandId, siteId: site, direction: to === 'off' ? 'out' : 'in', result: 'granted', level: to === 'off' ? undefined : (to as Level), offline: false });
      }
    }
    set({ presence, tick: s.tick + 1, events: newEvents.length ? [...newEvents, ...s.events].slice(0, 80) : s.events });
  },

  pushAlert: (a) => set((s) => ({ alerts: [{ ...a, id: ulid(), ts: Date.now() }, ...s.alerts].slice(0, 30) })),
}));

/* ---------- selectors / derived helpers ---------- */
export function scopedWorkers(s: Pick<State, 'workers' | 'role' | 'siteId'>): Worker[] {
  return s.workers.filter((w) => w.siteId === s.siteId && (s.role !== 'contractor' || w.contractorId === CONTRACTOR_SELF));
}

export function headcount(s: Pick<State, 'workers' | 'role' | 'siteId' | 'presence'>): { onSite: number; underground: number; byLevel: Record<Level, number> } {
  const byLevel: Record<Level, number> = { surface: 0, L1: 0, L2: 0, L3: 0, L4: 0 };
  let onSite = 0;
  for (const w of scopedWorkers(s)) {
    const p = s.presence[w.id];
    if (p && p !== 'off') {
      onSite++;
      byLevel[p]++;
    }
  }
  return { onSite, underground: onSite - byLevel.surface, byLevel };
}

export const DENIED_BASE: Record<SiteId, number> = { ZA: 7, CD: 5, ZM: 3 };
export const siteDevice = (site: SiteId): string => DEVICES[site][1];
export const siteMobile = mobileDevice;
export const siteLabel = (site: SiteId): string => {
  const s = siteById(site);
  return `${s.name} – ${s.place}`;
};
export const daysAgo = (n: number): number => TODAY - n * DAY;

/* ---------- memoised hooks (zustand v5 needs stable selector results) ---------- */
export function useScopedWorkers(): Worker[] {
  const workers = useApp((s) => s.workers);
  const role = useApp((s) => s.role);
  const siteId = useApp((s) => s.siteId);
  return useMemo(() => scopedWorkers({ workers, role, siteId }), [workers, role, siteId]);
}
export function useHeadcount(): ReturnType<typeof headcount> {
  const workers = useApp((s) => s.workers);
  const role = useApp((s) => s.role);
  const siteId = useApp((s) => s.siteId);
  const presence = useApp((s) => s.presence);
  return useMemo(() => headcount({ workers, role, siteId, presence }), [workers, role, siteId, presence]);
}
