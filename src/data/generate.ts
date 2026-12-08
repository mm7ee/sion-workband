import { Rng } from './rng';
import { FIRST, LAST, LICENCES, TRADES } from './names';
import type { Band, Contractor, Level, Location, Site, SiteId, TapEvent, Worker } from './types';
import { ulid } from './ulid';

export const DAY = 86_400_000;
/** Start of "today" in local time; all expiries are stored as day offsets so the story stays true every day */
export const TODAY = (() => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
})();
export const dateFromDays = (days: number): Date => new Date(TODAY + days * DAY);

export const SITES: Site[] = [
  { id: 'ZA', code: 'RST', name: 'Mabala Platinum', place: 'Rustenburg', country: 'South Africa', flag: '🇿🇦', protection: 'POPIA', tz: 'Africa/Johannesburg' },
  { id: 'CD', code: 'KZI', name: 'Kivu Copper', place: 'Kolwezi', country: 'DRC', flag: '🇨🇩', protection: 'Code du numérique', tz: 'Africa/Lubumbashi' },
  { id: 'ZM', code: 'LSH', name: 'Luanshya North', place: 'Copperbelt', country: 'Zambia', flag: '🇿🇲', protection: 'DPA 2021', tz: 'Africa/Lusaka' },
];
export const siteById = (id: SiteId): Site => SITES.find((s) => s.id === id) ?? SITES[0];

export const CONTRACTORS: Contractor[] = [
  { id: 'kopano', name: 'Kopano Drilling', short: 'Kopano', color: '#3D8BF2', light: '#2F7FE0', trade: 'drilling' },
  { id: 'ikhwezi', name: 'Ikhwezi Shaft Sinkers', short: 'Ikhwezi', color: '#C2932F', light: '#A8771A', trade: 'shaft' },
  { id: 'lumiere', name: 'Lumière Électrique Katanga', short: 'Lumière', color: '#2BB673', light: '#1F9A60', trade: 'electrical' },
  { id: 'zambezi', name: 'Zambezi Haulage', short: 'Zambezi', color: '#9A7BFF', light: '#8A68F5', trade: 'haulage' },
  { id: 'mvula', name: 'Mvula Ventilation', short: 'Mvula', color: '#E0679A', light: '#D2528A', trade: 'ventilation' },
];
export const contractorById = (id: string): Contractor => CONTRACTORS.find((c) => c.id === id) ?? CONTRACTORS[0];

const SITE_PLAN: Record<SiteId, { count: number; contractors: [string, number][] }> = {
  ZA: { count: 128, contractors: [['kopano', 40], ['ikhwezi', 30], ['mvula', 25], ['zambezi', 33]] },
  CD: { count: 96, contractors: [['lumiere', 38], ['kopano', 32], ['mvula', 26]] },
  ZM: { count: 78, contractors: [['zambezi', 30], ['kopano', 18], ['ikhwezi', 16], ['lumiere', 14]] },
};

export const DEVICES: Record<SiteId, string[]> = {
  ZA: ['GATE-RST-01', 'GATE-RST-02', 'GATE-RST-03', 'SHAFT-RST-01'],
  CD: ['GATE-KZI-01', 'GATE-KZI-02', 'SHAFT-KZI-01'],
  ZM: ['GATE-LSH-01', 'GATE-LSH-02', 'SHAFT-LSH-01'],
};
export const READER_MODEL: Record<string, string> = {
  'GATE-RST-01': 'ZKTeco', 'GATE-RST-02': 'Suprema', 'GATE-RST-03': 'HID', 'SHAFT-RST-01': 'Suprema',
  'GATE-KZI-01': 'Suprema', 'GATE-KZI-02': 'ZKTeco', 'SHAFT-KZI-01': 'HID',
  'GATE-LSH-01': 'HID', 'GATE-LSH-02': 'ZKTeco', 'SHAFT-LSH-01': 'Suprema',
};
export const mobileDevice = (site: SiteId): string => `MOB-${siteById(site).code}-S1`;

/** Scripted scenario workers so the gate demo tells the same story every time */
interface Featured {
  first: string; last: string; contractorId: string;
  inductionDays: number; medicalDays: number; licenceDays: number; medicalFit?: boolean;
  accessLevel: Level; scenario?: Scenario; blocked?: boolean;
}
export type Scenario = 'valid' | 'medical' | 'blocked' | 'licence';
export const SCENARIOS: Scenario[] = ['valid', 'medical', 'blocked', 'licence'];

const FEATURED: Record<SiteId, Featured[]> = {
  ZA: [
    { first: 'Thabo', last: 'Mokoena', contractorId: 'kopano', inductionDays: 212, medicalDays: 461, licenceDays: 330, accessLevel: 'L3', scenario: 'valid' },
    { first: 'Lerato', last: 'Dlamini', contractorId: 'mvula', inductionDays: 140, medicalDays: -3, licenceDays: 190, accessLevel: 'L2', scenario: 'medical' },
    { first: 'Sipho', last: 'Ndlovu', contractorId: 'ikhwezi', inductionDays: 96, medicalDays: 220, licenceDays: 120, accessLevel: 'L4', scenario: 'blocked', blocked: true },
    { first: 'Naledi', last: 'Khumalo', contractorId: 'zambezi', inductionDays: 180, medicalDays: 300, licenceDays: 6, accessLevel: 'L1', scenario: 'licence' },
  ],
  CD: [
    { first: 'Jean-Claude', last: 'Ilunga', contractorId: 'lumiere', inductionDays: 250, medicalDays: 410, licenceDays: 280, accessLevel: 'L3', scenario: 'valid' },
    { first: 'Christelle', last: 'Kalala', contractorId: 'mvula', inductionDays: 120, medicalDays: -5, licenceDays: 150, accessLevel: 'L2', scenario: 'medical' },
    { first: 'Dieudonné', last: 'Mukendi', contractorId: 'kopano', inductionDays: 77, medicalDays: 200, licenceDays: 99, accessLevel: 'L3', scenario: 'blocked', blocked: true },
    { first: 'Espérance', last: 'Ngoy', contractorId: 'lumiere', inductionDays: 160, medicalDays: 280, licenceDays: 6, accessLevel: 'L1', scenario: 'licence' },
  ],
  ZM: [
    { first: 'Chanda', last: 'Mwale', contractorId: 'zambezi', inductionDays: 199, medicalDays: 390, licenceDays: 260, accessLevel: 'L3', scenario: 'valid' },
    { first: 'Bupe', last: 'Phiri', contractorId: 'ikhwezi', inductionDays: 88, medicalDays: -2, licenceDays: 140, accessLevel: 'L2', scenario: 'medical' },
    { first: 'Mwila', last: 'Tembo', contractorId: 'kopano', inductionDays: 66, medicalDays: 240, licenceDays: 170, accessLevel: 'L4', scenario: 'blocked', blocked: true },
    { first: 'Musonda', last: 'Chola', contractorId: 'lumiere', inductionDays: 150, medicalDays: 210, licenceDays: 6, accessLevel: 'L1', scenario: 'licence' },
    { first: 'Tiwonge', last: 'Banda', contractorId: 'zambezi', inductionDays: 140, medicalDays: 7, licenceDays: 200, accessLevel: 'L2' },
  ],
};

const RATE: Record<Contractor['trade'], number> = { drilling: 142, shaft: 156, electrical: 168, haulage: 118, ventilation: 131 };

export interface Seed {
  workers: Worker[];
  bands: Band[];
  presence: Record<string, Location>;
  scenarioWorkers: Record<SiteId, Record<Scenario, string>>;
  history: TapEvent[];
}

function complianceDays(rng: Rng): [number, number, number] {
  // ~85% fully compliant, ~10% something expiring ≤30d, ~5% something expired
  const bucket = rng.weighted([['ok', 85], ['soon', 10], ['expired', 5]] as const);
  const ok = () => rng.int(45, 700);
  const vals: [number, number, number] = [ok(), ok(), ok()];
  if (bucket !== 'ok') {
    const which = rng.int(0, 2);
    vals[which] = bucket === 'soon' ? rng.int(1, 30) : -rng.int(1, 40);
  }
  return vals;
}

export function generate(): Seed {
  const rng = new Rng(4127);
  const workers: Worker[] = [];
  const bands: Band[] = [];
  const presence: Record<string, Location> = {};
  const scenarioWorkers = { ZA: {}, CD: {}, ZM: {} } as Record<SiteId, Record<Scenario, string>>;
  const usedNames = new Set<string>();
  let serial = 4100;

  for (const site of SITES) {
    const plan = SITE_PLAN[site.id];
    const nextBandId = () => {
      serial += rng.int(1, 9);
      return `WB-${site.id}-${String(serial).padStart(6, '0')}`;
    };
    const featured = FEATURED[site.id];
    for (let i = 0; i < plan.count; i++) {
      const f = featured[i];
      const contractorId = f ? f.contractorId : rng.weighted(plan.contractors);
      const contractor = CONTRACTORS.find((c) => c.id === contractorId)!;
      let first = f?.first ?? rng.pick(FIRST[site.id]);
      let last = f?.last ?? rng.pick(LAST[site.id]);
      let guard = 0;
      while (!f && usedNames.has(`${first} ${last}`) && guard++ < 20) {
        first = rng.pick(FIRST[site.id]);
        last = rng.pick(LAST[site.id]);
      }
      usedNames.add(`${first} ${last}`);
      const [ind, med, lic] = f ? [f.inductionDays, f.medicalDays, f.licenceDays] : complianceDays(rng);
      const id = `W-${site.id}-${String(i + 1).padStart(3, '0')}`;
      const bandId = nextBandId();
      const levels: Level[] = ['L1', 'L2', 'L3', 'L4'];
      const worker: Worker = {
        id, first, last, contractorId, siteId: site.id,
        trade: rng.pick(TRADES[contractor.trade]),
        bandId,
        phone: site.id === 'ZA' ? `+27 8${rng.int(1, 4)} ${rng.int(100, 999)} ${rng.int(1000, 9999)}` : site.id === 'CD' ? `+243 8${rng.int(1, 9)} ${rng.int(100, 999)} ${rng.int(1000, 9999)}` : `+260 97 ${rng.int(100, 999)} ${rng.int(1000, 9999)}`,
        inductionDays: ind, medicalDays: med, licenceDays: lic,
        medicalFit: f ? f.medicalFit ?? true : !rng.chance(0.012),
        licence: LICENCES[contractor.trade],
        accessLevel: f?.accessLevel ?? rng.weighted(levels.map((l, k) => [l, 4 - k * 0.6] as const)),
        hourlyRate: RATE[contractor.trade] + rng.int(-12, 18),
      };
      workers.push(worker);
      if (f?.scenario) scenarioWorkers[site.id][f.scenario] = id;
      bands.push({ id: bandId, siteId: site.id, state: f?.blocked ? 'blocked' : 'active', workerId: id, reason: f?.blocked ? 'lost' : 'new', changedAt: f?.blocked ? TODAY - 6 * DAY + 9.5 * 3600_000 : TODAY - rng.int(20, 300) * DAY });

      // presence
      const compliant = ind >= 0 && med >= 0 && worker.medicalFit && !f?.blocked;
      if (f?.scenario) presence[id] = 'off';
      else if (compliant && rng.chance(0.68)) {
        const allowed: Level[] = ['surface', ...levels.slice(0, levels.indexOf(worker.accessLevel) + 1)];
        presence[id] = rng.chance(0.38) ? 'surface' : rng.pick(allowed);
      } else presence[id] = 'off';
    }
    for (let s = 0; s < 14; s++) bands.push({ id: nextBandId(), siteId: site.id, state: 'stock', workerId: null, changedAt: TODAY - rng.int(2, 60) * DAY });
    for (let s = 0; s < 3; s++) bands.push({ id: nextBandId(), siteId: site.id, state: 'retired', workerId: null, reason: rng.pick(['damaged', 'expired'] as const), changedAt: TODAY - rng.int(30, 200) * DAY });
  }

  // a little history so the live feed is not empty on load
  const history: TapEvent[] = [];
  const hr = new Rng(77);
  const now = Date.now();
  for (const site of SITES) {
    const sw = workers.filter((w) => w.siteId === site.id && presence[w.id] !== 'off');
    for (let k = 0; k < 6; k++) {
      const w = hr.pick(sw);
      const ts = now - (k + 1) * hr.int(40, 140) * 1000;
      history.push({ id: ulid(ts, () => hr.float()), deviceId: hr.pick(DEVICES[site.id]), ts, workerId: w.id, bandId: w.bandId, siteId: site.id, direction: 'in', result: 'granted', level: presence[w.id] as Level, offline: false });
    }
  }
  history.sort((a, b) => b.ts - a.ts);
  return { workers, bands, presence, scenarioWorkers, history };
}

export const SEED = generate();
export const WORKER_INDEX: Map<string, Worker> = new Map(SEED.workers.map((w) => [w.id, w]));
export const workerById = (id: string): Worker | undefined => WORKER_INDEX.get(id);
export const fullName = (w: Worker): string => `${w.first} ${w.last}`;
export const initials = (w: Worker): string => `${w.first[0]}${w.last[0]}`.toUpperCase();
export const shortName = (w: Worker): string => `${w.first[0]}. ${w.last}`;

export type Compliance = 'ok' | 'soon' | 'expired';
export function docStatus(days: number): Compliance {
  if (days < 0) return 'expired';
  if (days <= 30) return 'soon';
  return 'ok';
}
export function workerCompliance(w: Worker): Compliance {
  const s = [w.inductionDays, w.medicalDays, w.licenceDays].map(docStatus);
  if (!w.medicalFit || s.includes('expired')) return 'expired';
  if (s.includes('soon')) return 'soon';
  return 'ok';
}

/** deterministic per-worker hours for a given day offset (0 = today) */
export function shiftHours(w: Worker, dayOffset: number): number {
  const r = new Rng(hash(`${w.id}:${dayOffset}`));
  const dow = new Date(TODAY + dayOffset * DAY).getDay();
  if (dow === 0 && r.chance(0.8)) return 0;
  if (r.chance(0.08)) return 0;
  return Math.round((8 + r.float() * 3.5 + (dow === 6 ? -3 : 0)) * 4) / 4;
}
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** recent taps for a worker profile timeline */
export function recentTaps(w: Worker): { ts: number; deviceId: string; direction: 'in' | 'out'; level: Level }[] {
  const r = new Rng(hash(w.id));
  const out: { ts: number; deviceId: string; direction: 'in' | 'out'; level: Level }[] = [];
  for (let d = 0; d < 3; d++) {
    const start = TODAY - d * DAY + (5.5 + r.float()) * 3600_000;
    const end = start + (8 + r.float() * 2.5) * 3600_000;
    const level = r.pick<Level>(['surface', 'L1', 'L2', 'L3']);
    if (end < Date.now()) out.push({ ts: end, deviceId: r.pick(DEVICES[w.siteId]), direction: 'out', level });
    if (start < Date.now()) out.push({ ts: start, deviceId: r.pick(DEVICES[w.siteId]), direction: 'in', level });
  }
  return out.sort((a, b) => b.ts - a.ts).slice(0, 6);
}
