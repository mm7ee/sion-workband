import type { Lang } from '@/data/types';

const loc = (l: Lang) => (l === 'fr' ? 'fr-FR' : 'en-GB');
export const TZ = 'Africa/Johannesburg';

export const fmtTime = (ts: number, l: Lang, seconds = true): string =>
  new Intl.DateTimeFormat(loc(l), { hour: '2-digit', minute: '2-digit', second: seconds ? '2-digit' : undefined, hour12: false, timeZone: TZ }).format(ts);
export const fmtDate = (ts: number | Date, l: Lang): string =>
  new Intl.DateTimeFormat(loc(l), { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ }).format(ts);
export const fmtDayMonth = (ts: number | Date, l: Lang): string =>
  new Intl.DateTimeFormat(loc(l), { day: '2-digit', month: 'short', timeZone: TZ }).format(ts);
export const fmtDateTime = (ts: number, l: Lang): string =>
  new Intl.DateTimeFormat(loc(l), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).format(ts);
export const fmtNum = (n: number, l: Lang, digits = 0): string =>
  new Intl.NumberFormat(loc(l), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
export const fmtPct = (n: number, l: Lang): string => new Intl.NumberFormat(loc(l), { style: 'percent', maximumFractionDigits: 1 }).format(n);
export const fmtMoney = (n: number, l: Lang, currency = 'ZAR'): string =>
  new Intl.NumberFormat(loc(l), { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
export const shortId = (id: string): string => `${id.slice(0, 6)}…${id.slice(-4)}`;
