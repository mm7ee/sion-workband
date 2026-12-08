import { Icon, type IconName } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CONTRACTORS, SITES, shortName, siteById, workerById } from '@/data/generate';
import type { Alert, SiteId } from '@/data/types';
import { useApp, useScopedWorkers } from '@/store/useApp';
import { ALERT_ROLES, CONTRACTOR_SELF, access } from '@/lib/permissions';
import { fmtMoney, fmtNum, fmtTime } from '@/lib/format';
import { useNow } from '@/lib/hooks';
import { sfx } from '@/lib/audio';
import { Section } from '@/components/Section';
import { Phone } from '@/components/Phone';
import { Logo } from '@/components/Logo';
import { CURRENCY, PERIODS, download, payrollRows, periodLabel, toCsv, toXlsx, type Period } from '@/features/payroll/payroll';

const KIND_ICON: Record<Alert['kind'], { name: IconName; tone: string }> = {
  medicalExpiry: { name: 'alert', tone: 'text-[#F2C94C]' },
  licenceExpiry: { name: 'alert', tone: 'text-[#F2C94C]' },
  inductionExpiry: { name: 'alert', tone: 'text-[#F2C94C]' },
  denied: { name: 'ban', tone: 'text-[#ff8c8f]' },
  blocked: { name: 'lock', tone: 'text-[#ff8c8f]' },
  conflict: { name: 'syncWarn', tone: 'text-[#b9a8ff]' },
};

function useAlertText() {
  const { t } = useTranslation();
  return (a: Alert) => {
    const w = workerById(a.workerId);
    const name = w ? shortName(w) : a.workerId;
    const site = w ? siteById(w.siteId).name : '';
    return t(`alerts.msg.${a.kind}`, { name, site, days: a.days ?? '', licence: w?.licence ?? '' });
  };
}

function AlertPhone() {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const alerts = useApp((s) => s.alerts);
  const pushAlert = useApp((s) => s.pushAlert);
  const workers = useApp((s) => s.workers);
  const [channel, setChannel] = useState<'chat' | 'sms'>('chat');
  const now = useNow(30_000);
  const text = useAlertText();
  const list = useMemo(() => [...alerts].reverse().slice(-8), [alerts]);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [list.length, channel]);

  const sendTest = () => {
    const soon = workers.filter((w) => w.medicalDays > 0 && w.medicalDays <= 30);
    const w = soon[Math.floor(Math.random() * soon.length)] ?? workers[0];
    pushAlert({ kind: 'medicalExpiry', workerId: w.id, days: w.medicalDays, channel });
    sfx.click();
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="seg" role="radiogroup" aria-label="Channel">
        {(['chat', 'sms'] as const).map((c) => (
          <button key={c} role="radio" aria-checked={channel === c} onClick={() => setChannel(c)} className={`relative rounded-full px-4 py-1.5 text-xs font-medium ${channel === c ? 'text-onaccent' : 'text-ink-muted'}`}>
            {channel === c && <motion.span layoutId="chan" className="absolute inset-0 rounded-full bg-accent" />}
            <span className="relative">{t(`alerts.${c}`)}</span>
          </button>
        ))}
      </div>
      <Phone label={t('alerts.eyebrow')} time={fmtTime(now, lang, false)}>
        <div className={`flex items-center gap-3 border-b px-4 py-3 ${channel === 'chat' ? 'border-veil/5 bg-[#10233f]' : 'border-veil/5 bg-[#0d1a2e]'}`}>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-800"><Logo size={24} /></span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-white">{channel === 'chat' ? t('alerts.sender') : '+27 10 000 4127'}</p>
            <p className="text-[11px] text-white/65">{channel === 'chat' ? 'online' : 'SMS'}</p>
          </div>
        </div>
        <div ref={scroller} className="scroll-thin h-[455px] space-y-2 overflow-y-auto px-3 py-3" aria-live="polite" data-lenis-prevent>
          <p className="py-1 text-center text-[10px] uppercase tracking-wider text-white/60">{t('alerts.today')}</p>
          <AnimatePresence initial={false}>
            {list.map((a) => (
              <motion.div key={a.id} layout initial={{ opacity: 0, y: 16, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 480, damping: 30 }}
                className={channel === 'chat' ? 'max-w-[88%] rounded-2xl rounded-tl-md bg-[#1b3358] px-3 py-2 text-[13px] text-white shadow' : 'max-w-[88%] rounded-2xl bg-[#26364d] px-3 py-2 text-[13px] text-white'}>
                {channel === 'sms' && <span className="font-mono text-[11px] text-white/60">{t('alerts.smsPrefix')} </span>}
                <Icon name={KIND_ICON[a.kind].name} size={13} strokeWidth={1.3} className={`-mt-0.5 mr-1.5 align-middle ${KIND_ICON[a.kind].tone}`} />
                {text(a)}
                {channel === 'sms' && <span className="mt-1 block text-[10px] text-white/60">{t('alerts.reply')}</span>}
                <span className="mt-0.5 block text-right font-mono text-[10px] text-white/70">{fmtTime(a.ts, lang, false)}{channel === 'chat' && <span className="ml-1 inline-flex text-[#53bdeb]"><span className="sr-only">read</span><Icon name="check" size={10} strokeWidth={1.6} /><Icon name="check" size={10} strokeWidth={1.6} className="-ml-1.5" /></span>}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Phone>
      <button className="btn-ghost" onClick={sendTest}><Icon name="send" size={15} />{t('alerts.simulate')}</button>
    </div>
  );
}

function PayrollPanel() {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const role = useApp((s) => s.role);
  const siteId = useApp((s) => s.siteId);
  const allWorkers = useApp((s) => s.workers);
  const scoped = useScopedWorkers();
  const perm = access(role, 'payroll');
  const [period, setPeriod] = useState<Period>('thisWeek');
  const [contractor, setContractor] = useState('all');
  const [site, setSite] = useState<SiteId>(siteId);
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => setSite(siteId), [siteId]);

  const lockedContractor = role === 'contractor' ? CONTRACTOR_SELF : contractor;
  const workers = useMemo(() => {
    const base = role === 'admin' ? allWorkers.filter((w) => w.siteId === site) : scoped;
    return base.filter((w) => lockedContractor === 'all' || w.contractorId === lockedContractor);
  }, [role, allWorkers, scoped, site, lockedContractor]);
  const rows = useMemo(() => payrollRows(workers, period), [workers, period]);
  const total = rows.reduce((s, r) => s + r.gross, 0);
  const hours = rows.reduce((s, r) => s + r.hours, 0);
  const cur = CURRENCY[role === 'admin' ? site : siteId].code;
  const headers = [t('payroll.cols.worker'), 'ID', t('payroll.cols.band'), t('payroll.cols.contractor'), t('payroll.cols.site'), t('payroll.cols.days'), t('payroll.cols.hours'), t('payroll.cols.rate'), t('payroll.cols.gross'), 'CCY'];

  const run = (kind: 'csv' | 'xlsx') => {
    if (perm !== 'yes' || progress !== null) return;
    setDone(null);
    setProgress(0);
    const start = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - start) / 1100);
      setProgress(k);
      if (k < 1) return requestAnimationFrame(tick);
      const name = `sion-workband_payroll_${site}_${lockedContractor}_${periodLabel(period)}`;
      if (kind === 'csv') download(`${name}.csv`, toCsv(rows, headers), 'text/csv;charset=utf-8');
      else void toXlsx(rows, headers, `${t(`payroll.periods.${period}`)}`, `${name}.xlsx`);
      setProgress(null);
      setDone(t('payroll.done', { rows: rows.length }));
      sfx.chime();
    };
    requestAnimationFrame(tick);
  };

  if (perm === 'no') {
    return (
      <motion.div layout className="glass grid h-full min-h-[300px] place-items-center p-6 text-center">
        <div>
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-veil/[0.06] text-ink-muted hairline"><Icon name="lock" size={26} strokeWidth={1} /></span>
          <p className="mt-2 font-display text-lg font-semibold">{t('payroll.title')}</p>
          <p className="mt-1 text-sm text-ink-faint">{t('payroll.noAccess')}</p>
        </div>
      </motion.div>
    );
  }

  const select = 'w-full rounded-xl bg-veil/[0.04] px-3 py-2 text-sm ring-1 ring-veil/10 outline-none focus:ring-accent [&>option]:bg-navy-900';
  return (
    <motion.div layout className="glass p-5" data-tour="payroll">
      <h3 className="font-display text-xl font-semibold">{t('payroll.title')}</h3>
      <p className="text-sm text-ink-faint">{t('payroll.sub')}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-xs text-ink-faint">{t('payroll.period')}
          <select className={`${select} mt-1`} value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
            {PERIODS.map((p) => <option key={p} value={p}>{t(`payroll.periods.${p}`)}</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-faint">{t('payroll.contractor')}
          <select className={`${select} mt-1`} value={lockedContractor} disabled={role === 'contractor'} onChange={(e) => setContractor(e.target.value)}>
            <option value="all">{t('payroll.allContractors')}</option>
            {CONTRACTORS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-faint">{t('payroll.site')}
          <select className={`${select} mt-1`} value={site} disabled={role !== 'admin'} onChange={(e) => setSite(e.target.value as SiteId)}>
            {SITES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4 overflow-hidden rounded-xl hairline">
        <table className="w-full text-left text-[12.5px]">
          <caption className="sr-only">{t('payroll.preview')}</caption>
          <thead className="bg-veil/[0.04] text-[11px] text-ink-faint">
            <tr><th className="px-3 py-2 font-medium">{t('payroll.cols.worker')}</th><th className="hidden px-3 py-2 font-medium sm:table-cell">{t('payroll.cols.band')}</th><th className="px-3 py-2 text-right font-medium">{t('payroll.cols.hours')}</th><th className="px-3 py-2 text-right font-medium">{t('payroll.cols.gross')}</th></tr>
          </thead>
          <tbody>
            {rows.slice(0, 5).map((r) => (
              <tr key={r.workerId} className="border-t border-veil/5">
                <td className="px-3 py-2">{r.worker}</td>
                <td className="hidden px-3 py-2 font-mono text-[11px] text-ink-muted sm:table-cell">{r.band}</td>
                <td className="px-3 py-2 text-right font-mono">{fmtNum(r.hours, lang, 1)}</td>
                <td className="px-3 py-2 text-right font-mono">{fmtMoney(r.gross, lang, r.currency)}</td>
              </tr>
            ))}
            <tr className="border-t border-veil/10 bg-veil/[0.03] font-semibold">
              <td className="px-3 py-2">{t('payroll.total')} · {rows.length}</td>
              <td className="hidden sm:table-cell" />
              <td className="px-3 py-2 text-right font-mono">{fmtNum(hours, lang, 1)}</td>
              <td className="px-3 py-2 text-right font-mono text-accent">{fmtMoney(total, lang, cur)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button className="btn-primary" disabled={perm !== 'yes' || progress !== null} onClick={() => run('xlsx')}><Icon name="download" size={15} />{t('payroll.xlsx')}</button>
        <button className="btn-ghost" disabled={perm !== 'yes' || progress !== null} onClick={() => run('csv')}><Icon name="download" size={15} />{t('payroll.csv')}</button>
        <AnimatePresence mode="wait">
          {progress !== null ? (
            <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 items-center gap-2" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-veil/10"><div className="h-full rounded-full bg-gradient-to-r from-teal to-orange" style={{ width: `${progress * 100}%` }} /></div>
              <span className="font-mono text-[11px] text-ink-faint">{t('payroll.generating')}</span>
            </motion.div>
          ) : done ? (
            <motion.span key="d" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="inline-flex items-center gap-1 text-xs text-green"><Icon name="checkCircle" size={13} />{done}</motion.span>
          ) : null}
        </AnimatePresence>
      </div>
      {perm === 'read' && <p className="mt-3 text-xs text-violet"><Icon name="eye" size={13} className="-mt-0.5 mr-1.5 align-middle" />{t('payroll.readOnly')}</p>}
    </motion.div>
  );
}

export function AlertsSection() {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const showAlerts = ALERT_ROLES.includes(role);
  const showPayroll = access(role, 'payroll') !== 'no';
  // copy follows what this role can actually see
  const k = showAlerts && showPayroll ? '' : showPayroll ? 'Payroll' : 'Only';
  return (
    <Section id="alerts" eyebrow={t(`alerts.eyebrow${k}`)} title={t(`alerts.title${k === 'Payroll' ? 'Payroll' : ''}`)} sub={t(`alerts.sub${k === 'Payroll' ? 'Payroll' : ''}`)}>
      <div className={`grid items-start gap-8 ${showAlerts && showPayroll ? 'lg:grid-cols-[auto_1fr]' : ''}`}>
        {showAlerts && <AlertPhone />}
        {showPayroll && <PayrollPanel />}
      </div>
    </Section>
  );
}

