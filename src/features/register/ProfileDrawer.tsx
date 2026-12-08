import { Icon } from '@/components/icons/Icon';
import { canSee } from '@/lib/permissions';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { contractorById, dateFromDays, docStatus, fullName, recentTaps, workerById } from '@/data/generate';
import type { Level } from '@/data/types';
import { useApp } from '@/store/useApp';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { scrollToSection } from '@/lib/scroll';
import { Avatar } from '@/components/Avatar';
import { Ripple } from '@/components/Ripple';

const ringColor = { ok: '#2BB673', soon: '#F2C94C', expired: '#E5484D' } as const;

function ComplianceRing({ label, days, horizon, delay }: { label: string; days: number; horizon: number; delay: number }) {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const status = docStatus(days);
  const frac = Math.max(0.02, Math.min(1, days / horizon));
  const R = 34;
  const C = 2 * Math.PI * R;
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative h-[88px] w-[88px]">
        <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="44" cy="44" r={R} fill="none" stroke="rgb(var(--veil) / 0.08)" strokeWidth="7" />
          <motion.circle cx="44" cy="44" r={R} fill="none" stroke={ringColor[status]} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: status === 'expired' ? 0 : C * (1 - frac) }} transition={{ delay, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <span className="font-display text-lg font-semibold leading-none" style={{ color: ringColor[status] }}>{status === 'expired' ? <Icon name="x" size={20} strokeWidth={1.6} /> : days}</span>
        </div>
      </div>
      <p className="mt-2 text-xs font-medium">{label}</p>
      <p className="text-[11px] text-ink-faint">{days < 0 ? t('profile.expiredAgo', { count: -days }) : t('profile.daysLeft', { count: days })}</p>
      <p className="font-mono text-[10px] text-ink-faint">{fmtDate(dateFromDays(days), lang)}</p>
    </div>
  );
}

export function ProfileDrawer() {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const id = useApp((s) => s.selectedWorkerId);
  const close = useApp((s) => s.selectWorker);
  const workers = useApp((s) => s.workers);
  const bands = useApp((s) => s.bands);
  const events = useApp((s) => s.events);
  const selectBand = useApp((s) => s.selectBand);
  const panel = useRef<HTMLDivElement>(null);
  const w = id ? workers.find((x) => x.id === id) ?? workerById(id) : undefined;

  useEffect(() => {
    if (!id) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close(null);
    window.addEventListener('keydown', esc);
    panel.current?.focus();
    return () => window.removeEventListener('keydown', esc);
  }, [id, close]);

  const taps = useMemo(() => {
    if (!w) return [];
    const live = events.filter((e) => e.workerId === w.id).map((e) => ({ ts: e.ts, deviceId: e.deviceId, direction: e.direction, level: (e.level ?? 'surface') as Level, result: e.result }));
    return [...live, ...recentTaps(w).map((x) => ({ ...x, result: 'granted' as const }))].sort((a, b) => b.ts - a.ts).slice(0, 7);
  }, [w, events]);

  const band = w ? bands[w.bandId] : undefined;
  const c = w ? contractorById(w.contractorId) : undefined;

  return (
    <AnimatePresence>
      {w && c && (
        <>
          <motion.div className="fixed inset-0 z-[75] bg-navy-950/60 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => close(null)} />
          <motion.aside
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={fullName(w)}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="glass-strong scroll-thin fixed bottom-0 right-0 top-0 z-[76] w-full max-w-[520px] overflow-y-auto !rounded-none !rounded-l-3xl p-6 outline-none"
            data-lenis-prevent
          >
            <div className="flex items-start gap-4">
              <Avatar worker={w} size={64} />
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-2xl font-semibold leading-tight">{fullName(w)}</h3>
                <p className="text-sm text-ink-muted">{w.trade} · {c.name}</p>
                <p className="mt-1 font-mono text-xs text-ink-faint">{w.id} · {t('profile.phone')} {w.phone}</p>
              </div>
              <button className="grid h-9 w-9 place-items-center rounded-full hairline hover:bg-veil/10" onClick={() => close(null)} aria-label={t('profile.close')}><Icon name="x" size={14} strokeWidth={1.4} /></button>
            </div>

            <h4 className="mb-3 mt-7 text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('profile.compliance')}</h4>
            <div className="grid grid-cols-3 gap-2">
              <ComplianceRing label={t('profile.induction')} days={w.inductionDays} horizon={365} delay={0.15} />
              <ComplianceRing label={t('profile.medical')} days={w.medicalDays} horizon={365} delay={0.25} />
              <ComplianceRing label={t('profile.licence')} days={w.licenceDays} horizon={365} delay={0.35} />
            </div>
            <div className="mt-4 rounded-xl bg-veil/[0.03] p-3 hairline">
              <p className="text-sm font-medium">{t('profile.medicalLabel', { fit: w.medicalFit ? t('profile.fit') : t('profile.unfit'), date: fmtDate(dateFromDays(w.medicalDays), lang) })}</p>
              <p className="mt-1 flex items-start gap-1.5 text-xs text-ink-faint"><Icon name="lock" size={13} className="mt-px" />{t('profile.popia')}</p>
            </div>

            <h4 className="mb-3 mt-7 text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('profile.wristband')}</h4>
            <div className="flex items-center gap-4 rounded-xl bg-veil/[0.03] p-4 hairline">
              <span className="relative grid h-12 w-12 place-items-center text-teal">
                {band?.state === 'active' && <Ripple color="#14A89B" rings={2} />}
                <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><rect x="6" y="18" width="52" height="28" rx="14" fill="none" stroke={band?.state === 'active' ? '#14A89B' : '#E5484D'} strokeWidth="4.5" /><circle cx="40" cy="32" r="5.5" fill="#F28C28" /></svg>
              </span>
              <div className="flex-1">
                <p className="font-mono text-sm">{w.bandId}</p>
                <p className={`text-xs ${band?.state === 'active' ? 'text-green' : 'text-red'}`}>{band ? t(`life.states.${band.state}`) : '—'}{band?.state === 'blocked' && band.reason ? ` · ${t(`life.reasons.${band.reason}`)}` : ''}</p>
                <p className="text-xs text-ink-faint">{t('profile.access')}: {t(`dash.level.${w.accessLevel}`)}</p>
              </div>
              {canSee(useApp.getState().role, 'lifecycle') && (
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { selectBand(w.bandId); close(null); window.setTimeout(() => scrollToSection('lifecycle'), 120); }}>{t('profile.openLifecycle')} →</button>
              )}
            </div>

            <h4 className="mb-3 mt-7 text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('profile.documents')}</h4>
            <ul className="space-y-2">
              {[
                { k: 'induction', days: w.inductionDays, name: t('profile.docs.induction') },
                { k: 'medical', days: w.medicalDays, name: t('profile.docs.medical') },
                { k: 'licence', days: w.licenceDays, name: t('profile.docs.licence', { licence: w.licence }) },
                { k: 'id', days: 9999, name: t('profile.docs.id') },
              ].map((d, i) => (
                <motion.li key={d.k} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.05 }} className="flex items-center gap-3 rounded-xl bg-veil/[0.03] px-3 py-2.5 hairline">
                  <span className="grid h-9 w-8 place-items-center rounded-md bg-red/15 font-mono text-[9px] font-bold text-red">PDF</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{d.name}</span>
                    <span className="block font-mono text-[11px] text-ink-faint">{w.id.toLowerCase()}-{d.k}.pdf{d.days < 9999 ? ` · ${fmtDate(dateFromDays(d.days), lang)}` : ''}</span>
                  </span>
                  {d.days < 9999 && <span className="h-2 w-2 rounded-full" style={{ background: ringColor[docStatus(d.days)] }} />}
                </motion.li>
              ))}
            </ul>

            <h4 className="mb-3 mt-7 text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('profile.recentTaps')}</h4>
            <ol className="relative ml-2 space-y-3 border-l border-veil/10 pl-5">
              {taps.map((tp, i) => (
                <motion.li key={`${tp.ts}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.04 }} className="relative">
                  <span className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-navy-900 ${tp.result === 'denied' ? 'bg-red' : tp.direction === 'in' ? 'bg-teal' : 'bg-ink-faint'}`} />
                  <p className="text-sm">
                    <span className="font-medium">{tp.direction === 'in' ? t('gate.eventIn') : t('gate.eventOut')}</span>
                    <span className="text-ink-muted"> · {t(`dash.levelShort.${tp.level}`)}</span>
                    {tp.result === 'denied' && <span className="text-red"> · {t('gate.denied')}</span>}
                  </p>
                  <p className="font-mono text-[11px] text-ink-faint">{fmtDateTime(tp.ts, lang)} · {tp.deviceId}</p>
                </motion.li>
              ))}
            </ol>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
