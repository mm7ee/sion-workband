import { CONTRACTORS, DAY, TODAY, docStatus, hash, shiftHours, shortName, workerCompliance } from '@/data/generate';
import { Rng } from '@/data/rng';
import type { Worker } from '@/data/types';

export function sparkline(seed: string, end: number, n = 14, jitter = 0.12): number[] {
  const r = new Rng(hash(seed));
  const out: number[] = [];
  let v = end * (0.85 + r.float() * 0.2);
  for (let i = 0; i < n - 1; i++) {
    v = Math.max(0, v * (1 + (r.float() - 0.5) * jitter));
    out.push(v);
  }
  out.push(end);
  return out;
}

export function weekHours(workers: Worker[]): { name: string; hours: number; color: string; light: string; contractor: string }[] {
  const dow = (new Date(TODAY).getDay() + 6) % 7; // Monday = 0
  return workers
    .map((w) => {
      let h = 0;
      for (let d = -dow; d <= 0; d++) h += shiftHours(w, d) * (d === 0 ? Math.min(1, (Date.now() - TODAY) / (17 * 3600_000)) : 1);
      const c = CONTRACTORS.find((x) => x.id === w.contractorId)!;
      return { name: shortName(w), hours: Math.round(h * 10) / 10, color: c.color, light: c.light, contractor: c.short };
    })
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 16);
}

/** hourly headcount over the last 24 h, shaped by three shift changes, ending at the live value */
export function headcount24(seed: string, current: number): { hour: string; value: number; ts: number }[] {
  const r = new Rng(hash(seed));
  const now = Date.now();
  const out: { hour: string; value: number; ts: number }[] = [];
  for (let i = 23; i >= 0; i--) {
    const ts = now - i * 3600_000;
    const h = new Date(ts).getHours() + new Date(ts).getMinutes() / 60;
    const shape = 0.55 + 0.35 * Math.max(0, Math.sin(((h - 5) / 24) * Math.PI * 2)) + 0.1 * Math.cos(((h - 14) / 8) * Math.PI * 2);
    const dip = [6, 14, 22].some((s) => Math.abs(h - s) < 0.6) ? 0.8 : 1;
    out.push({ ts, hour: `${String(new Date(ts).getHours()).padStart(2, '0')}:00`, value: Math.round(current * shape * dip * (0.95 + r.float() * 0.1)) });
  }
  out[out.length - 1].value = current;
  return out;
}

export function complianceByContractor(workers: Worker[]): { name: string; ok: number; soon: number; expired: number }[] {
  return CONTRACTORS.map((c) => {
    const ws = workers.filter((w) => w.contractorId === c.id);
    const row = { name: c.short, ok: 0, soon: 0, expired: 0 };
    for (const w of ws) row[workerCompliance(w)]++;
    return row;
  }).filter((r) => r.ok + r.soon + r.expired > 0);
}

export function expiringTimeline(workers: Worker[]): { week: string; start: number; induction: number; medical: number; licence: number }[] {
  const weeks = Array.from({ length: 9 }, (_, i) => ({ week: `+${i * 7}`, start: TODAY + i * 7 * DAY, induction: 0, medical: 0, licence: 0 }));
  for (const w of workers) {
    for (const [k, d] of [['induction', w.inductionDays], ['medical', w.medicalDays], ['licence', w.licenceDays]] as const) {
      if (d >= 0 && d < 63) weeks[Math.floor(d / 7)][k]++;
    }
  }
  return weeks;
}

export function expiringCount(workers: Worker[]): number {
  return workers.filter((w) => [w.inductionDays, w.medicalDays, w.licenceDays].some((d) => docStatus(d) === 'soon')).length;
}

export type Range = 'today' | 'd7' | 'd30' | 'ytd';
export interface TrendPoint { ts: number; label: string; onSite: number; underground: number }

/**
 * Headcount trend for the console. Today = hourly (ends at the live value); 7d = every 6 h;
 * 30d = daily peak; YTD = monthly peak. Seeded so it is stable between renders.
 */
export function trend(range: Range, seed: string, onSite: number, underground: number, lang: 'en' | 'fr'): TrendPoint[] {
  const r = new Rng(hash(`${seed}-${range}`));
  const loc = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const ug = onSite ? underground / onSite : 0.6;
  const now = Date.now();
  const out: TrendPoint[] = [];
  const shape = (h: number) => 0.55 + 0.35 * Math.max(0, Math.sin(((h - 5) / 24) * Math.PI * 2)) + 0.1 * Math.cos(((h - 14) / 8) * Math.PI * 2);
  const push = (ts: number, label: string, v: number, ugRatio: number) => out.push({ ts, label, onSite: Math.max(0, Math.round(v)), underground: Math.max(0, Math.round(v * ugRatio)) });
  if (range === 'today') {
    for (let i = 23; i >= 0; i--) {
      const ts = now - i * 3600_000;
      const d = new Date(ts);
      const h = d.getHours() + d.getMinutes() / 60;
      const dip = [6, 14, 22].some((s) => Math.abs(h - s) < 0.6) ? 0.8 : 1;
      push(ts, `${String(d.getHours()).padStart(2, '0')}:00`, onSite * shape(h) * dip * (0.95 + r.float() * 0.1), ug * (0.9 + r.float() * 0.12));
    }
  } else if (range === 'd7') {
    const fmt = new Intl.DateTimeFormat(loc, { weekday: 'short' });
    for (let i = 27; i >= 0; i--) {
      const ts = now - i * 6 * 3600_000;
      const d = new Date(ts);
      const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.62 : 1;
      push(ts, fmt.format(d), onSite * shape(d.getHours()) * weekend * (0.92 + r.float() * 0.14), ug * (0.88 + r.float() * 0.14));
    }
  } else if (range === 'd30') {
    const fmt = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' });
    let drift = 0.9;
    for (let i = 29; i >= 0; i--) {
      const ts = now - i * DAY;
      const d = new Date(ts);
      drift = Math.min(1.08, Math.max(0.82, drift + (r.float() - 0.45) * 0.04));
      const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.7 : 1;
      push(ts, fmt.format(d), onSite * 1.05 * drift * weekend * (0.93 + r.float() * 0.12), ug * (0.9 + r.float() * 0.12));
    }
  } else {
    const fmt = new Intl.DateTimeFormat(loc, { month: 'short' });
    const year = new Date(now).getFullYear();
    const months = new Date(now).getMonth() + 1;
    for (let m = 0; m < months; m++) {
      const ts = new Date(year, m, 15).getTime();
      // ramp-up through the year as contractors mobilise; December shutdown dip
      const ramp = 0.62 + (m / 11) * 0.42 + (r.float() - 0.5) * 0.06;
      push(ts, fmt.format(new Date(ts)), onSite * 1.1 * ramp * (m === 11 ? 0.92 : 1), ug * (0.86 + r.float() * 0.12));
    }
  }
  if (range === 'today' && out.length) {
    out[out.length - 1].onSite = onSite;
    out[out.length - 1].underground = underground;
  }
  return out;
}

export interface MixSlice { id: string; name: string; value: number; color: string; light: string }
export function mixByContractor(workers: Worker[], presence: Record<string, string>): MixSlice[] {
  return CONTRACTORS.map((c) => ({
    id: c.id,
    name: c.short,
    color: c.color,
    light: c.light,
    value: workers.filter((w) => w.contractorId === c.id && presence[w.id] && presence[w.id] !== 'off').length,
  })).filter((s) => workers.some((w) => w.contractorId === s.id));
}

export type DocKind = 'induction' | 'medical' | 'licence';
export interface AttentionRow { worker: Worker; doc: DocKind; days: number }
/** the most urgent document per worker, split into expiring (0–30 d) and lapsed (< 0) */
export function attention(workers: Worker[]): { soon: AttentionRow[]; expired: AttentionRow[] } {
  const soon: AttentionRow[] = [];
  const expired: AttentionRow[] = [];
  for (const w of workers) {
    const docs: [DocKind, number][] = [['induction', w.inductionDays], ['medical', w.medicalDays], ['licence', w.licenceDays]];
    docs.sort((a, b) => a[1] - b[1]);
    const [doc, days] = docs[0];
    if (days < 0) expired.push({ worker: w, doc, days });
    else if (docStatus(days) === 'soon') soon.push({ worker: w, doc, days });
  }
  soon.sort((a, b) => a.days - b.days);
  expired.sort((a, b) => a.days - b.days);
  return { soon, expired };
}

export function avgDaysToExpiry(workers: Worker[]): number {
  const v = workers.map((w) => Math.min(w.inductionDays, w.medicalDays, w.licenceDays)).filter((d) => d >= 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}
