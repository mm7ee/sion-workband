import type { TFunction } from 'i18next';
import { dateFromDays, workerById } from '@/data/generate';
import type { Band, Lang, TapEvent } from '@/data/types';
import { fmtDayMonth } from '@/lib/format';

export type Tone = 'ok' | 'warn' | 'err';
export interface TapDescription {
  tone: Tone;
  headline: string;
  access: string;
  reason?: string;
  warning?: string;
  alert: boolean;
}

export function describeTap(e: TapEvent, band: Band | undefined, t: TFunction, lang: Lang): TapDescription {
  const w = workerById(e.workerId);
  const levelNum = e.level && e.level !== 'surface' ? e.level.slice(1) : null;
  const access = levelNum ? t('gate.levelAccess', { level: levelNum }) : t('gate.surfaceAccess');
  if (e.result === 'denied') {
    let reason = t('gate.reasons.unknown');
    if (e.reason === 'medical' && w) reason = t('gate.reasons.medical', { date: fmtDayMonth(dateFromDays(w.medicalDays), lang) });
    if (e.reason === 'blocked') reason = t('gate.reasons.blocked', { date: band ? fmtDayMonth(band.changedAt, lang) : '' });
    if (e.reason === 'induction') reason = t('gate.reasons.induction');
    return { tone: 'err', headline: t('gate.denied'), access: '', reason, alert: true };
  }
  if (e.result === 'warning' && w) {
    return { tone: 'warn', headline: t('gate.granted'), access, warning: t('gate.reasons.licenceSoon', { licence: w.licence, days: w.licenceDays }), alert: true };
  }
  return { tone: 'ok', headline: t('gate.granted'), access, alert: false };
}

export const toneColor: Record<Tone, string> = { ok: '#2BB673', warn: '#2BB673', err: '#E5484D' };
