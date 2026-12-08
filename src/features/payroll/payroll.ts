import { CONTRACTORS, DAY, TODAY, contractorById, fullName, shiftHours, siteById } from '@/data/generate';
import type { SiteId, Worker } from '@/data/types';

export type Period = 'thisWeek' | 'lastWeek' | 'thisMonth' | 'last30';
export const PERIODS: Period[] = ['thisWeek', 'lastWeek', 'thisMonth', 'last30'];
export const CURRENCY: Record<SiteId, { code: string; fx: number }> = { ZA: { code: 'ZAR', fx: 1 }, CD: { code: 'USD', fx: 1 / 18.2 }, ZM: { code: 'ZMW', fx: 1.46 } };

export function periodRange(p: Period): [number, number] {
  const dow = (new Date(TODAY).getDay() + 6) % 7;
  if (p === 'thisWeek') return [-dow, 0];
  if (p === 'lastWeek') return [-dow - 7, -dow - 1];
  if (p === 'thisMonth') return [-(new Date(TODAY).getDate() - 1), 0];
  return [-29, 0];
}

export interface PayRow {
  worker: string; workerId: string; band: string; contractor: string; site: string; days: number; hours: number; rate: number; gross: number; currency: string;
}

export function payrollRows(workers: Worker[], period: Period): PayRow[] {
  const [a, b] = periodRange(period);
  return workers.map((w) => {
    let hours = 0;
    let days = 0;
    for (let d = a; d <= b; d++) {
      const h = shiftHours(w, d);
      if (h > 0) days++;
      hours += h;
    }
    const cur = CURRENCY[w.siteId];
    const rate = Math.round(w.hourlyRate * cur.fx * 100) / 100;
    return { worker: fullName(w), workerId: w.id, band: w.bandId, contractor: contractorById(w.contractorId).name, site: siteById(w.siteId).name, days, hours: Math.round(hours * 100) / 100, rate, gross: Math.round(hours * rate * 100) / 100, currency: cur.code };
  }).filter((r) => r.hours > 0);
}

export function periodLabel(period: Period): string {
  const [a, b] = periodRange(period);
  const f = (d: number) => new Date(TODAY + d * DAY).toISOString().slice(0, 10);
  return `${f(a)}_${f(b)}`;
}

export function toCsv(rows: PayRow[], headers: string[]): string {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = rows.map((r) => [r.worker, r.workerId, r.band, r.contractor, r.site, r.days, r.hours, r.rate, r.gross, r.currency].map(esc).join(','));
  return '﻿' + [headers.map(esc).join(','), ...body].join('\r\n');
}

export function download(name: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function toXlsx(rows: PayRow[], headers: string[], sheet: string, filename: string): Promise<void> {
  const XLSX = await import('xlsx');
  const aoa = [headers, ...rows.map((r) => [r.worker, r.workerId, r.band, r.contractor, r.site, r.days, r.hours, r.rate, r.gross, r.currency])];
  const total = rows.reduce((s, r) => s + r.gross, 0);
  const hours = rows.reduce((s, r) => s + r.hours, 0);
  aoa.push(['TOTAL', '', '', '', '', '', Math.round(hours * 100) / 100, '', Math.round(total * 100) / 100, rows[0]?.currency ?? '']);
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 14 }, { wch: 26 }, { wch: 18 }, { wch: 6 }, { wch: 8 }, { wch: 8 }, { wch: 12 }, { wch: 8 }];
  ws['!autofilter'] = { ref: `A1:J${rows.length + 1}` };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheet.slice(0, 31));
  XLSX.writeFile(wb, filename);
}

export const ALL_CONTRACTORS = CONTRACTORS;
