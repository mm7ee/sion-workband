import { toggleTheme, useTheme } from '@/lib/theme';
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CONTRACTORS, SITES, contractorById, dateFromDays, fullName, siteById, workerById } from '@/data/generate';
import type { Level, Worker } from '@/data/types';
import { DENIED_BASE, useApp, useScopedWorkers } from '@/store/useApp';
import { useInView, useIsMobile, useOnceInView, useReducedMotion } from '@/lib/hooks';
import { ALERT_ROLES, ROLE_PERSON, access, canSee } from '@/lib/permissions';
import type { RoleId } from '@/data/types';
import { scrollToSection } from '@/lib/nav';
import { fmtDayMonth, fmtNum, fmtPct, fmtTime } from '@/lib/format';
import { CountUp } from '@/components/CountUp';
import { Avatar, PersonaAvatar } from '@/components/Avatar';
import { Flag } from '@/components/Flag';
import { Logo } from '@/components/Logo';
import { Icon, type IconName } from './icons';
import { DOC_C, SERIES_C, STATUS_C, type ChartMode } from './Charts';
import { attention, avgDaysToExpiry, complianceByContractor, expiringTimeline, mixByContractor, sparkline, trend, weekHours, type AttentionRow, type Range } from './data';

const MineScene = lazy(() => import('@/scenes/MineScene'));
const TrendChart = lazy(() => import('./Charts').then((m) => ({ default: m.TrendChart })));
const MixDonut = lazy(() => import('./Charts').then((m) => ({ default: m.MixDonut })));
const ComplianceChart = lazy(() => import('./Charts').then((m) => ({ default: m.ComplianceChart })));
const HoursChart = lazy(() => import('./Charts').then((m) => ({ default: m.HoursChart })));
const ExpiringChart = lazy(() => import('./Charts').then((m) => ({ default: m.ExpiringChart })));

const LEVELS: Level[] = ['surface', 'L1', 'L2', 'L3', 'L4'];
const RANGES: Range[] = ['today', 'd7', 'd30', 'ytd'];
const ease = [0.2, 0.8, 0.2, 1] as const;

/* ─────────────────────────── small building blocks ─────────────────────────── */

function Card({ children, className = '', i = 0, id }: { children: ReactNode; className?: string; i?: number; id?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      id={id}
      initial={reduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-6%' }}
      transition={{ duration: 0.5, delay: i * 0.06, ease }}
      className={`cx-card scroll-mt-28 ${className}`}
    >
      {children}
    </motion.div>
  );
}

function CardHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h4 className="font-display text-[15px] font-semibold text-ink">{title}</h4>
        {sub && <p className="mt-0.5 text-xs text-ink-faint">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

function Seg<T extends string>({ value, options, onChange, label, id }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string; id: string }) {
  return (
    <div className="cx-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}>
          {value === o.v && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full" style={{ background: 'rgb(var(--cx-strong))' }} transition={{ type: 'spring', stiffness: 480, damping: 38 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function MiniSpark({ data, className = '' }: { data: number[]; className?: string }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const y = (v: number) => 30 - ((v - min) / (max - min || 1)) * 26;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${y(v)}`).join(' ');
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={className} aria-hidden="true">
      <polyline points={`0,32 ${pts} 100,32`} fill="currentColor" opacity="0.12" />
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Kpi({ k, icon, label, value, digits, suffix, sub, spark, i, invert = false }: { k: 1 | 2 | 3 | 4; icon: IconName; label: string; value: number; digits?: number; suffix?: string; sub: string; spark: number[]; i: number; invert?: boolean }) {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const first = spark[0] || 1;
  const delta = (spark[spark.length - 1] - first) / first;
  const good = invert ? delta <= 0 : delta >= 0;
  return (
    <Card i={i} className="!bg-transparent !shadow-none">
      <div className="cx-kpi relative h-full overflow-hidden p-5" data-k={k}>
        <div className="flex items-start justify-between">
          <p className="k-ink text-sm font-medium">{label}</p>
          <span className="k-ink grid h-8 w-8 place-items-center rounded-full" style={{ background: "rgb(var(--cx-card) / 0.5)" }}><Icon name={icon} size={16} /></span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3">
          <CountUp value={value} digits={digits} suffix={suffix} className="block whitespace-nowrap font-display text-[2rem] font-semibold leading-none tabular-nums text-ink" />
          <MiniSpark data={spark} className="k-ink h-9 w-20 min-w-0 shrink opacity-90" />
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono font-semibold ${good ? 'k-ink' : 'text-ink'}`} style={{ background: "rgb(var(--cx-card) / 0.55)" }} title={t('console.vsPrev')}>
            <Icon name={delta >= 0 ? 'up' : 'dn'} size={11} strokeWidth={2.4} />
            {fmtPct(Math.abs(delta), lang)}
          </span>
          <span className="truncate text-ink-muted">{sub}</span>
        </div>
      </div>
    </Card>
  );
}

function Empty({ show }: { show: boolean }) {
  const { t } = useTranslation();
  return (
    <AnimatePresence>
      {show && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-ink-faint">
          {t('console.noData')}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function Pill({ tone, children }: { tone: 'ok' | 'soon' | 'expired'; children: ReactNode }) {
  const c = { ok: 'rgb(var(--cx-ok))', soon: 'rgb(var(--cx-soon))', expired: 'rgb(var(--cx-bad))' }[tone];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ color: c, background: `color-mix(in srgb, ${c} 12%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${c} 28%, transparent)` }}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

/* ─────────────────────────── sidebar ─────────────────────────── */

type NavId = 'overview' | 'map' | 'attention' | 'register' | 'bands' | 'gates' | 'offline' | 'alerts' | 'payroll' | 'arch';
const NAV_GROUPS: { g: 'main' | 'workforce' | 'ops' | 'data'; items: { id: NavId; icon: IconName; target: string; internal?: boolean }[] }[] = [
  { g: 'main', items: [{ id: 'overview', icon: 'grid', target: 'cx-top', internal: true }, { id: 'map', icon: 'map', target: 'cx-map', internal: true }, { id: 'attention', icon: 'alert', target: 'cx-attention', internal: true }] },
  { g: 'workforce', items: [{ id: 'register', icon: 'users', target: 'register' }, { id: 'bands', icon: 'band', target: 'lifecycle' }] },
  { g: 'ops', items: [{ id: 'gates', icon: 'gate', target: 'gate' }, { id: 'offline', icon: 'wifiOff', target: 'offline' }, { id: 'alerts', icon: 'bell', target: 'alerts' }] },
  { g: 'data', items: [{ id: 'payroll', icon: 'file', target: 'alerts' }, { id: 'arch', icon: 'layers', target: 'architecture' }] },
];

/** console links only lead to what the signed-in role can open */
const navAllowed = (role: RoleId, it: { id: NavId; target: string; internal?: boolean }): boolean =>
  it.internal ? true : it.id === 'payroll' ? access(role, 'payroll') !== 'no' : it.id === 'alerts' ? ALERT_ROLES.includes(role) : canSee(role, it.target);
const navFor = (role: RoleId) => NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((it) => navAllowed(role, it)) })).filter((g) => g.items.length);

function Sidebar({ collapsed, active, onNav, badges }: { collapsed: boolean; active: NavId; onNav: (id: NavId, target: string, internal?: boolean) => void; badges: Partial<Record<NavId, number>> }) {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const siteId = useApp((s) => s.siteId);
  const setSite = useApp((s) => s.setSite);
  const setPermissions = useApp((s) => s.setPermissions);
  const person = ROLE_PERSON[role];
  const site = siteById(siteId);
  return (
    <motion.aside
      animate={{ width: collapsed ? 84 : 256 }}
      transition={{ duration: 0.35, ease }}
      className="cx-line relative hidden shrink-0 flex-col border-r lg:flex"
      style={{ background: 'rgb(var(--cx-side))' }}
      aria-label={t('console.sections')}
    >
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <Logo size={34} />
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }} className="min-w-0">
              <p className="font-display text-[15px] font-semibold leading-tight text-ink">Sion WorkBand</p>
              <p className="truncate text-[11px] uppercase tracking-[0.18em] text-ink-faint">{t('console.name')}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* site switcher */}
      <div className={`mx-4 mb-2 rounded-2xl p-1.5 ${collapsed ? 'flex flex-col items-center gap-1' : ''}`} style={{ background: 'rgb(var(--cx-hover))' }}>
        {!collapsed && <p className="truncate px-2 pb-1.5 pt-1 text-xs font-medium text-ink">{site.name}</p>}
        <div className={`flex gap-1 ${collapsed ? 'flex-col' : ''}`} role="group" aria-label={t('app.site')}>
          {SITES.map((s) => (
            <button key={s.id} type="button" onClick={() => setSite(s.id)} aria-pressed={siteId === s.id} title={s.name} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition-colors ${siteId === s.id ? 'text-ink shadow-sm' : 'text-ink-faint hover:text-ink'}`} style={siteId === s.id ? { background: 'rgb(var(--cx-card))' } : undefined}>
              <Flag site={s.id} size={16} />
              {!collapsed && s.id}
            </button>
          ))}
        </div>
      </div>

      <nav className="cx-scroll flex-1 overflow-y-auto px-4 pb-4">
        {navFor(role).map(({ g, items }) => (
          <div key={g} className="mt-4">
            {!collapsed ? <p className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-faint">{t(`console.groups.${g}`)}</p> : <div className="cx-line mx-3 mb-2 border-t" />}
            <ul className="space-y-0.5">
              {items.map((it) => (
                <li key={it.id}>
                  <button type="button" className={`cx-nav relative ${collapsed ? 'justify-center !px-0' : ''}`} aria-current={active === it.id ? 'page' : undefined} onClick={() => onNav(it.id, it.target, it.internal)} title={collapsed ? t(`console.nav.${it.id}`) : undefined}>
                    <Icon name={it.icon} size={18} />
                    {!collapsed && <span className="flex-1 truncate text-left">{t(`console.nav.${it.id}`)}</span>}
                    {!!badges[it.id] && (
                      <span className={`grid min-w-[20px] place-items-center rounded-full px-1.5 text-[10px] font-bold text-white ${collapsed ? 'absolute right-2 top-1' : ''}`} style={{ background: it.id === 'offline' ? '#6E4BE0' : '#B4520A' }}>
                        {badges[it.id]}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-4">
        <button type="button" onClick={() => setPermissions(true)} className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:brightness-95 ${collapsed ? 'justify-center' : ''}`} style={{ background: 'rgb(var(--cx-hover))' }} title={t('app.permissions')}>
          <PersonaAvatar role={role} initials={person.initials} size={36} />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{person.name}</span>
                <span className="block truncate text-[11px] text-ink-faint">{t('roles.' + role)}</span>
              </span>
              <Icon name="shield" size={16} className="text-ink-faint" />
            </>
          )}
        </button>
      </div>
    </motion.aside>
  );
}

/* ─────────────────────────── top bar ─────────────────────────── */

function Search({ workers }: { workers: Worker[] }) {
  const { t } = useTranslation();
  const selectWorker = useApp((s) => s.selectWorker);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return workers.filter((w) => fullName(w).toLowerCase().includes(s) || w.id.toLowerCase().includes(s) || w.bandId.toLowerCase().includes(s)).slice(0, 6);
  }, [q, workers]);
  useEffect(() => setCursor(0), [q]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);
  const pick = (w: Worker) => {
    selectWorker(w.id);
    setOpen(false);
    setQ('');
  };
  return (
    <div ref={box} className="relative min-w-0 flex-1 sm:max-w-md">
      <label className="cx-input flex items-center gap-2.5 px-3.5 py-2.5 text-sm">
        <Icon name="search" size={16} className="text-ink-faint" />
        <span className="sr-only">{t('console.search')}</span>
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(results.length - 1, c + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
            else if (e.key === 'Enter' && results[cursor]) pick(results[cursor]);
            else if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={t('console.search')}
          className="w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-ink-faint"
          role="combobox"
          aria-expanded={open && !!q}
          aria-controls="cx-search-list"
          aria-autocomplete="list"
        />
      </label>
      <AnimatePresence>
        {open && q && (
          <motion.ul id="cx-search-list" role="listbox" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }} className="cx-tip absolute left-0 right-0 top-12 z-40 p-1.5">
            {results.length === 0 && <li className="px-3 py-2 text-sm text-ink-faint">{t('console.noResults')}</li>}
            {results.map((w, i) => {
              const c = contractorById(w.contractorId);
              return (
                <li key={w.id} role="option" aria-selected={i === cursor}>
                  <button type="button" onMouseEnter={() => setCursor(i)} onClick={() => pick(w)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left" style={i === cursor ? { background: 'rgb(var(--cx-hover))' } : undefined}>
                    <Avatar worker={w} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{fullName(w)}</span>
                      <span className="block truncate font-mono text-[11px] text-ink-faint">{w.id} · {w.bandId}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] text-ink-muted"><span className="h-2 w-2 rounded-full" style={{ background: c.light }} />{c.short}</span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function Bell() {
  const { t } = useTranslation();
  const alerts = useApp((s) => s.alerts);
  const lang = useApp((s) => s.lang);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const unread = Math.max(0, alerts.length - seen);
  useEffect(() => {
    if (!open) return;
    setSeen(alerts.length);
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open, alerts.length]);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${t('console.notifications')} (${unread})`} className="cx-input relative grid h-10 w-10 place-items-center text-ink-muted hover:text-ink">
        <Icon name="bell" size={18} />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span key={unread} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-[#B4520A] px-1 text-[10px] font-bold text-white ring-2" style={{ ['--tw-ring-color' as string]: 'rgb(var(--cx-bg))' }}>
              {unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.16 }} className="cx-tip absolute right-0 top-12 z-40 w-[min(22rem,80vw)] p-2">
            <p className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-ink-faint">{t('console.notifications')}</p>
            <ul className="cx-scroll max-h-72 space-y-1 overflow-y-auto">
              {alerts.slice(0, 8).map((a) => {
                const w = workerById(a.workerId);
                if (!w) return null;
                return (
                  <li key={a.id} className="flex gap-2.5 rounded-lg px-2 py-2 text-sm" style={{ background: 'rgb(var(--cx-hover) / 0.6)' }}>
                    <Avatar worker={w} size={28} />
                    <span className="min-w-0">
                      <span className="block text-[13px] leading-snug text-ink">{t(`alerts.msg.${a.kind}`, { name: fullName(w), days: a.days ?? 0, licence: w.licence, site: siteById(w.siteId).name })}</span>
                      <span className="font-mono text-[11px] text-ink-faint">{fmtTime(a.ts, lang, false)} · {a.channel.toUpperCase()}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            {ALERT_ROLES.includes(useApp.getState().role) && <button type="button" onClick={() => { setOpen(false); scrollToSection('alerts'); }} className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold cx-link hover:underline">
              {t('console.viewAll')} <Icon name="chevron" size={14} />
            </button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────── widgets ─────────────────────────── */

function AttentionTable({ rows, tab, setTab, counts, mode }: { rows: AttentionRow[]; tab: 'soon' | 'expired'; setTab: (t: 'soon' | 'expired') => void; counts: { soon: number; expired: number }; mode: ChartMode }) {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const selectWorker = useApp((s) => s.selectWorker);
  return (
    <>
      <CardHead
        title={t('console.nav.attention')}
        sub={t('console.attentionSub')}
        right={
          <Seg id="att" label={t('console.nav.attention')} value={tab} onChange={setTab} options={[{ v: 'soon', label: `${t('console.tabs.soon')} · ${counts.soon}` }, { v: 'expired', label: `${t('console.tabs.expired')} · ${counts.expired}` }]} />
        }
      />
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="cx-line border-b text-left text-[10.5px] uppercase tracking-[0.12em] text-ink-faint">
              <th className="px-2 pb-2.5 font-semibold">{t('console.cols.worker')}</th>
              <th className="px-2 pb-2.5 font-semibold">{t('console.cols.contractor')}</th>
              <th className="px-2 pb-2.5 font-semibold">{t('console.cols.doc')}</th>
              <th className="px-2 pb-2.5 text-right font-semibold">{t('console.cols.due')}</th>
              <th className="px-2 pb-2.5 font-semibold">{t('console.cols.status')}</th>
            </tr>
          </thead>
          <AnimatePresence mode="wait" initial={false}>
            <motion.tbody key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {rows.length === 0 && (
                <tr><td colSpan={5} className="px-2 py-8 text-center text-ink-faint">{t('console.empty')}</td></tr>
              )}
              {rows.map((r) => {
                const c = contractorById(r.worker.contractorId);
                return (
                  <tr key={r.worker.id + r.doc} className="cx-line group cursor-pointer border-b last:border-0 transition-colors" onClick={() => selectWorker(r.worker.id)} style={{}}>
                    <td className="px-2 py-2.5">
                      <button type="button" onClick={(e) => { e.stopPropagation(); selectWorker(r.worker.id); }} className="flex items-center gap-2.5 text-left">
                        <Avatar worker={r.worker} size={30} />
                        <span>
                          <span className="block font-medium text-ink group-hover:underline">{fullName(r.worker)}</span>
                          <span className="block font-mono text-[11px] text-ink-faint">{r.worker.id}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-2 py-2.5"><span className="flex items-center gap-2 text-ink-muted"><span className="h-2 w-2 rounded-full" style={{ background: mode === 'light' ? c.light : c.color }} />{c.short}</span></td>
                    <td className="px-2 py-2.5 text-ink-muted">{t(`dash.${r.doc}`)}</td>
                    <td className="px-2 py-2.5 text-right">
                      <span className="block font-medium tabular-nums text-ink">{fmtDayMonth(dateFromDays(r.days), lang)}</span>
                      <span className="block text-[11px] text-ink-faint">{r.days >= 0 ? t('console.inDays', { n: r.days }) : t('console.agoDays', { n: -r.days })}</span>
                    </td>
                    <td className="px-2 py-2.5"><Pill tone={r.days < 0 ? 'expired' : 'soon'}>{r.days < 0 ? t('dash.expired') : t('dash.soon')}</Pill></td>
                  </tr>
                );
              })}
            </motion.tbody>
          </AnimatePresence>
        </table>
      </div>
    </>
  );
}

function GateActivity({ workers }: { workers: Worker[] }) {
  const { t } = useTranslation();
  const events = useApp((s) => s.events);
  const siteId = useApp((s) => s.siteId);
  const lang = useApp((s) => s.lang);
  const ids = useMemo(() => new Set(workers.map((w) => w.id)), [workers]);
  const recent = useMemo(() => events.filter((e) => e.siteId === siteId && ids.has(e.workerId)).slice(0, 24), [events, siteId, ids]);
  const granted = recent.filter((e) => e.result !== 'denied').length;
  const denied = recent.length - granted;
  const last = recent[0];
  const lw = last ? workerById(last.workerId) : undefined;
  const bars = [...recent].reverse();
  return (
    <>
      <CardHead
        title={t('console.activity')}
        sub={t('console.activitySub', { n: recent.length })}
        right={<span className="flex items-center gap-1.5 rounded-full px-2 py-1 cx-ok text-[11px] font-semibold" style={{ background: 'rgb(var(--cx-ok) / 0.12)' }}><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />{t('console.live')}</span>}
      />
      <div className="flex h-24 items-end justify-end gap-[3px]" aria-hidden="true">
        <AnimatePresence initial={false}>
          {bars.map((e, i) => (
            <motion.span
              key={e.id}
              layout
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{ scaleY: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease }}
              className="w-[calc((100%-69px)/24)] shrink-0 origin-bottom rounded-t-[4px]"
              style={{ height: `${36 + ((e.ts / 1000 + i * 7) % 64)}%`, background: e.result === 'denied' ? '#D93D42' : e.direction === 'in' ? SERIES_C.light.onSite : 'rgb(var(--ink-faint) / 0.45)' }}
            />
          ))}
        </AnimatePresence>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{t('console.granted')}</p>
          <p className="font-display text-2xl font-semibold tabular-nums text-ink">{granted}</p>
        </div>
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{t('console.denied')}</p>
          <p className="font-display text-2xl font-semibold tabular-nums cx-bad">{denied}</p>
        </div>
      </div>
      <AnimatePresence mode="wait">
        {last && lw && (
          <motion.p key={last.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="mt-3 truncate font-mono text-[11px] text-ink-faint">
            {fmtTime(last.ts, lang)} · {last.direction === 'in' ? t('gate.eventIn') : t('gate.eventOut')} · {fullName(lw)} · {last.deviceId}
          </motion.p>
        )}
      </AnimatePresence>
      {canSee(useApp.getState().role, 'gate') && (
        <button type="button" onClick={() => scrollToSection('gate')} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold cx-link hover:underline">
          {t('console.openGate')} <Icon name="chevron" size={14} />
        </button>
      )}
    </>
  );
}

/* ─────────────────────────── console ─────────────────────────── */

/** `embedded`: inside the app workspace, which already provides navigation, theme and account controls */
export function Console({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const role = useApp((s) => s.role);
  const siteId = useApp((s) => s.siteId);
  const presence = useApp((s) => s.presence);
  const levelFilter = useApp((s) => s.levelFilter);
  const setLevelFilter = useApp((s) => s.setLevelFilter);
  const deniedSession = useApp((s) => s.deniedSession);
  const alerts = useApp((s) => s.alerts);
  const queue = useApp((s) => s.queue);
  const workers = useScopedWorkers();
  const reduced = useReducedMotion();
  const mobile = useIsMobile();

  const mode: ChartMode = useDeferredValue(useTheme((s) => s.theme));
  const [collapsed, setCollapsed] = useState(false);
  const [range, setRange] = useState<Range>('today');
  const [contractor, setContractor] = useState<string | null>(null);
  const [tab, setTab] = useState<'soon' | 'expired'>('soon');
  const [active, setActive] = useState<NavId>('overview');
  const [mapBig, setMapBig] = useState(false);
  const [mineRef, mineInView] = useInView<HTMLDivElement>();
  const [chartsRef, chartsSeen] = useOnceInView<HTMLDivElement>();
  const anim = chartsSeen && !reduced;

  // drop a contractor filter that does not exist at the new site / role
  useEffect(() => {
    if (contractor && !workers.some((w) => w.contractorId === contractor)) setContractor(null);
  }, [workers, contractor]);

  const cWorkers = useMemo(() => (contractor ? workers.filter((w) => w.contractorId === contractor) : workers), [workers, contractor]);
  const filtered = useMemo(() => (levelFilter ? cWorkers.filter((w) => presence[w.id] === levelFilter) : cWorkers), [cWorkers, presence, levelFilter]);

  const hc = useMemo(() => {
    const byLevel: Record<Level, number> = { surface: 0, L1: 0, L2: 0, L3: 0, L4: 0 };
    let onSite = 0;
    for (const w of cWorkers) {
      const p = presence[w.id];
      if (p && p !== 'off') { onSite++; byLevel[p as Level]++; }
    }
    return { onSite, underground: onSite - byLevel.surface, byLevel };
  }, [cWorkers, presence]);
  const allByLevel = useMemo(() => {
    const byLevel: Record<Level, number> = { surface: 0, L1: 0, L2: 0, L3: 0, L4: 0 };
    for (const w of workers) { const p = presence[w.id]; if (p && p !== 'off') byLevel[p as Level]++; }
    return byLevel;
  }, [workers, presence]);

  const inducted = cWorkers.length ? cWorkers.filter((w) => w.inductionDays >= 0).length / cWorkers.length : 0;
  const share = cWorkers.length && workers.length ? cWorkers.length / workers.length : 1;
  const denied = Math.round((DENIED_BASE[siteId] * (role === 'contractor' ? 0.3 : 1) + deniedSession[siteId]) * share);

  const seedKey = `${siteId}-${role}-${contractor ?? 'all'}`;
  const trendData = useMemo(() => trend(range, seedKey, hc.onSite, hc.underground, lang), [range, seedKey, hc.onSite, hc.underground, lang]);
  const peak = useMemo(() => trendData.reduce((m, p) => Math.max(m, p.onSite), 0), [trendData]);
  const mix = useMemo(() => mixByContractor(levelFilter ? workers.filter((w) => presence[w.id] === levelFilter) : workers, presence), [workers, presence, levelFilter]);
  const mixTotal = mix.reduce((a, b) => a + b.value, 0);
  const att = useMemo(() => attention(filtered), [filtered]);
  const comp = useMemo(() => complianceByContractor(filtered), [filtered]);
  const hours = useMemo(() => weekHours(filtered), [filtered]);
  const exp = useMemo(() => expiringTimeline(filtered).map((r) => ({ ...r, label: fmtDayMonth(r.start, lang) })), [filtered, lang]);
  const avgDays = useMemo(() => avgDaysToExpiry(filtered), [filtered]);
  const levelLabels = useMemo(() => Object.fromEntries(LEVELS.map((l) => [l, t(`dash.levelShort.${l}`)])) as Record<Level, string>, [t]);
  const levelLong = useMemo(() => Object.fromEntries(LEVELS.map((l) => [l, t(`dash.level.${l}`)])) as Record<Level, string>, [t]);
  const contractorsHere = CONTRACTORS.filter((c) => workers.some((w) => w.contractorId === c.id));
  const spark = (k: string, v: number, j?: number) => sparkline(`${k}${seedKey}${range}`, v, 14, j);

  const onNav = (id: NavId, target: string, internal?: boolean) => {
    setActive(id);
    scrollToSection(target, { offset: internal ? -96 : -64 });
  };
  const dc = DOC_C[mode];
  const st = STATUS_C[mode];

  return (
    <div className={`cx ${mode === 'dark' ? 'cx-dark' : ''} relative flex min-h-[900px] overflow-hidden`} data-tour="console">
      {!embedded && <Sidebar collapsed={collapsed} active={active} onNav={onNav} badges={{ attention: att.expired.length + att.soon.length, alerts: alerts.length, offline: queue.length }} />}

      <div className="min-w-0 flex-1">
        {/* top bar */}
        <div className="cx-line sticky top-0 z-30 flex items-center gap-3 border-b px-4 py-3.5 backdrop-blur sm:px-6" style={{ background: 'rgb(var(--cx-bg) / 0.85)' }}>
          {!embedded && <button type="button" onClick={() => setCollapsed((c) => !c)} className="hidden h-10 w-10 place-items-center rounded-xl text-ink-muted hover:text-ink lg:grid" aria-label={t('console.collapse')} aria-pressed={collapsed}>
            <Icon name="sidebar" size={18} />
          </button>}
          <Search workers={workers} />
          <div className="ml-auto flex items-center gap-2">
            {!embedded && <button type="button" onClick={toggleTheme} className="cx-input grid h-10 w-10 place-items-center text-ink-muted hover:text-ink" aria-label={mode === 'light' ? t('console.themeDark') : t('console.themeLight')}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={mode} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Icon name={mode === 'light' ? 'moon' : 'sun'} size={18} />
                </motion.span>
              </AnimatePresence>
            </button>}
            <Bell />
            {!embedded && <div className="hidden items-center gap-2.5 pl-2 sm:flex">
              <PersonaAvatar role={role} initials={ROLE_PERSON[role].initials} size={40} />
              <span className="hidden leading-tight xl:block">
                <span className="block text-sm font-semibold text-ink">{ROLE_PERSON[role].name}</span>
                <span className="block text-[11px] text-ink-faint">{t('roles.' + role)}</span>
              </span>
            </div>}
          </div>
        </div>

        {/* compact section nav for small screens */}
        {!embedded && <nav className="cx-scroll flex gap-1.5 overflow-x-auto px-4 pt-4 lg:hidden" aria-label={t('console.sections')}>
          {navFor(role).flatMap((g) => g.items).map((it) => (
            <button key={it.id} type="button" onClick={() => onNav(it.id, it.target, it.internal)} aria-current={active === it.id ? 'page' : undefined} className="cx-nav !w-auto shrink-0 whitespace-nowrap !py-1.5 text-xs">
              <Icon name={it.icon} size={14} />{t(`console.nav.${it.id}`)}
            </button>
          ))}
        </nav>}

        <div id="cx-top" className="scroll-mt-28 p-4 sm:p-6 xl:p-8">
          {/* page header */}
          <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              {!embedded && <>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">{t('console.eyebrow')}</p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-[1.9rem]">{t('console.title')}</h3>
              <p className="mt-1 text-sm text-ink-muted">{t('console.sub')}</p>
              </>}
              {embedded && <h3 className="sr-only">{t('console.title')}</h3>}
              <div className={`${embedded ? '' : 'mt-3 '}flex min-h-[28px] flex-wrap gap-2`}>
                <AnimatePresence>
                  {contractor && (
                    <motion.button key="c" type="button" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} onClick={() => setContractor(null)} className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-ink" style={{ background: 'rgb(var(--cx-card))', boxShadow: '0 0 0 1px rgb(var(--cx-line))' }} aria-label={`${t('console.clearFilter')}: ${contractorById(contractor).short}`}>
                      <span className="h-2 w-2 rounded-full" style={{ background: mode === 'light' ? contractorById(contractor).light : contractorById(contractor).color }} />
                      {t('console.filterBy', { name: contractorById(contractor).short })}
                      <Icon name="x" size={12} />
                    </motion.button>
                  )}
                  {levelFilter && (
                    <motion.button key="l" type="button" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} onClick={() => setLevelFilter(null)} className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-ink" style={{ background: 'rgb(var(--cx-card))', boxShadow: '0 0 0 1px rgb(var(--cx-line))' }} aria-label={`${t('console.clearFilter')}: ${levelLong[levelFilter]}`}>
                      <Icon name="layers" size={12} />
                      {t('dash.filter', { level: levelLong[levelFilter] })}
                      <Icon name="x" size={12} />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <Seg id="range" label={t('console.rangeLong.' + range)} value={range} onChange={setRange} options={RANGES.map((r) => ({ v: r, label: t(`console.range.${r}`) }))} />
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi i={0} k={1} icon="users" label={t('dash.kpi.onSite')} value={hc.onSite} sub={t('console.kpiSub.onSite', { n: fmtNum(cWorkers.length, lang) })} spark={spark('on', hc.onSite)} />
            <Kpi i={1} k={3} icon="down" label={t('dash.kpi.underground')} value={hc.underground} sub={t('console.kpiSub.underground', { pct: fmtPct(hc.onSite ? hc.underground / hc.onSite : 0, lang) })} spark={spark('ug', hc.underground)} />
            <Kpi i={2} k={2} icon="shield" label={t('dash.kpi.inducted')} value={inducted * 100} digits={1} suffix=" %" sub={`${att.soon.length} ${t('console.kpiSub.expiring')}`} spark={spark('in', inducted * 100, 0.03)} />
            <Kpi i={3} k={4} icon="ban" label={t('dash.kpi.denied')} value={denied} sub={t('console.kpiSub.denied')} spark={spark('dn', denied, 0.3)} invert />
          </div>

          <div ref={chartsRef} className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* trend */}
            <Card i={1} className="p-5 sm:p-6 xl:col-span-8">
              <CardHead
                title={t('console.trend')}
                sub={`${t('console.rangeLong.' + range)} · ${siteById(siteId).name}`}
                right={
                  <div className="text-right">
                    <p className="text-[11px] text-ink-faint">{t('console.peak')}</p>
                    <CountUp value={peak} className="font-display text-2xl font-semibold tabular-nums text-ink" />
                  </div>
                }
              />
              <div className="h-[270px]">
                <Suspense fallback={null}><TrendChart data={trendData} t={t} anim={anim} mode={mode} /></Suspense>
              </div>
              <ul className="mt-2 flex justify-center gap-5 text-xs text-ink-muted">
                <li className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: SERIES_C[mode].onSite }} />{t('console.onSite')}</li>
                <li className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: SERIES_C[mode].underground }} />{t('console.underground')}</li>
              </ul>
            </Card>

            {/* mix donut */}
            <Card i={2} className="flex flex-col p-5 sm:p-6 xl:col-span-4">
              <CardHead title={t('console.mix')} sub={levelFilter ? `${t('console.mixSub')} · ${levelLong[levelFilter]}` : t('console.mixSub')} />
              <div className="mx-auto h-[210px] w-full max-w-[240px]">
                <Suspense fallback={null}><MixDonut data={mix} mode={mode} selected={contractor} onSelect={setContractor} total={mixTotal} totalLabel={t('console.onSite')} anim={anim} /></Suspense>
              </div>
              <ul className="mt-4 grid grid-cols-1 gap-1 sm:grid-cols-2 xl:grid-cols-1" aria-label={t('console.mixHint')}>
                {mix.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => setContractor(contractor === m.id ? null : m.id)} aria-pressed={contractor === m.id} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${contractor && contractor !== m.id ? 'opacity-50' : ''}`} style={contractor === m.id ? { background: 'rgb(var(--cx-hover))' } : undefined}>
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: mode === 'light' ? m.light : m.color }} />
                      <span className="flex-1 truncate text-ink-muted">{m.name}</span>
                      <span className="font-mono font-semibold tabular-nums text-ink">{m.value}</span>
                      <span className="w-9 text-right font-mono text-[10px] text-ink-faint">{mixTotal ? Math.round((m.value / mixTotal) * 100) : 0}%</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-3 text-[11px] text-ink-faint">{t('console.mixHint')}</p>
            </Card>

            {/* live mine map */}
            <motion.div layout transition={{ duration: 0.45, ease }} className={mapBig ? 'xl:col-span-12' : 'xl:col-span-8'}>
              <Card i={1} id="cx-map" className="!bg-transparent">
                <div ref={mineRef} className={`cx-night night relative overflow-hidden rounded-[22px] transition-[height] duration-500 ${mapBig ? 'h-[560px] xl:h-[640px]' : 'h-[460px] xl:h-[500px]'}`} data-tour="mine">
                  <div className="absolute left-5 top-5 z-10">
                    <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-teal"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal" />{t('console.live')}</p>
                    <h4 className="mt-1 font-display text-lg font-semibold">{t('dash.mine')}</h4>
                    <p className="text-xs text-ink-faint">{t('dash.mineHint')}</p>
                  </div>
                  <div className="absolute right-4 top-4 z-10 flex flex-col items-end gap-2">
                    <button type="button" onClick={() => setMapBig((b) => !b)} className="hidden items-center gap-1.5 rounded-full bg-veil/10 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-veil/15 xl:inline-flex" aria-pressed={mapBig}>
                      <Icon name={mapBig ? 'shrink' : 'expand'} size={14} />{mapBig ? t('console.mapClose') : t('console.mapOpen')}
                    </button>
                    <ul className="flex max-w-[22rem] flex-wrap justify-end gap-1.5">
                      {contractorsHere.map((c) => (
                        <li key={c.id}>
                          <button type="button" onClick={() => setContractor(contractor === c.id ? null : c.id)} aria-pressed={contractor === c.id} className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${contractor === c.id ? 'bg-veil/20 text-ink' : contractor ? 'bg-black/20 text-ink-faint' : 'bg-black/25 text-ink-muted hover:text-ink'}`}>
                            <span className="h-2 w-2 rounded-full" style={{ background: c.color, boxShadow: contractor === c.id ? `0 0 8px ${c.color}` : undefined }} />{c.short}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 top-16">
                  <Suspense fallback={null}>
                    <MineScene workers={workers} presence={presence} byLevel={allByLevel} levelLabels={levelLabels} countLabel={(n) => t('dash.workers', { count: n })} filter={levelFilter} onFilter={setLevelFilter} active={mineInView} reduced={reduced} mobile={mobile} highlight={contractor} />
                  </Suspense>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap gap-1.5" role="group" aria-label={t('dash.mine')}>
                    {LEVELS.map((l) => (
                      <button key={l} type="button" onClick={() => setLevelFilter(levelFilter === l ? null : l)} aria-pressed={levelFilter === l} className={`chip ${levelFilter === l ? 'bg-teal text-onaccent' : 'bg-navy-950/60 text-ink-muted hover:text-ink'}`}>
                        {levelLabels[l]} <span className="font-mono">{hc.byLevel[l]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* compliance + health */}
            <motion.div layout transition={{ duration: 0.45, ease }} className={`grid gap-5 ${mapBig ? 'md:grid-cols-2 xl:col-span-12' : 'xl:col-span-4'}`}>
              <Card i={2} className="p-5 sm:p-6">
                <CardHead title={t('dash.compliance')} />
                <div className="relative h-[170px]">
                  <Empty show={filtered.length === 0} /><Suspense fallback={null}><ComplianceChart data={comp} t={t} anim={anim} mode={mode} /></Suspense>
                </div>
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-muted">
                  <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: st.ok }} /><Icon name="check" size={11} strokeWidth={2.4} />{t('dash.ok')}</li>
                  <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: st.soon }} /><Icon name="alert" size={11} strokeWidth={2.4} />{t('dash.soon')}</li>
                  <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: st.expired }} /><Icon name="x" size={11} strokeWidth={2.4} />{t('dash.expired')}</li>
                </ul>
              </Card>
              <Card i={3} className="p-5 sm:p-6">
                <CardHead title={t('console.health')} right={<Icon name="shield" size={18} className="text-ink-faint" />} />
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{t('console.inducted')}</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">{fmtPct(inducted, lang)}</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{t('console.lapsed')}</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums cx-bad">{att.expired.length}</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{t('console.avgDays')}</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">{fmtNum(avgDays, lang, 0)} {t('dash.days').slice(0, 1)}</p>
                  </div>
                </div>
                <div className="mt-4 flex h-2 overflow-hidden rounded-full" aria-hidden="true" style={{ background: 'rgb(var(--cx-hover))' }}>
                  {(() => {
                    const n = filtered.length || 1;
                    const ok = filtered.length - att.soon.length - att.expired.length;
                    return (
                      <>
                        <motion.span initial={{ width: 0 }} whileInView={{ width: `${(ok / n) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease }} style={{ background: st.ok }} />
                        <motion.span initial={{ width: 0 }} whileInView={{ width: `${(att.soon.length / n) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.1, ease }} style={{ background: st.soon }} className="ml-0.5" />
                        <motion.span initial={{ width: 0 }} whileInView={{ width: `${(att.expired.length / n) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.2, ease }} style={{ background: st.expired }} className="ml-0.5" />
                      </>
                    );
                  })()}
                </div>
                <button type="button" onClick={() => scrollToSection('register')} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold cx-link hover:underline">
                  {t('console.openRegister')} <Icon name="chevron" size={14} />
                </button>
              </Card>
            </motion.div>

            {/* attention table */}
            <Card i={1} id="cx-attention" className="p-5 sm:p-6 xl:col-span-8">
              <AttentionTable rows={(tab === 'soon' ? att.soon : att.expired).slice(0, 6)} tab={tab} setTab={setTab} counts={{ soon: att.soon.length, expired: att.expired.length }} mode={mode} />
              <button type="button" onClick={() => scrollToSection('register')} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold cx-link hover:underline">
                {t('console.viewAll')} <Icon name="chevron" size={14} />
              </button>
            </Card>

            {/* gate activity */}
            <Card i={2} className="p-5 sm:p-6 xl:col-span-4">
              <GateActivity workers={cWorkers} />
            </Card>

            {/* hours + expiring */}
            <Card i={1} className="p-5 sm:p-6 xl:col-span-7">
              <CardHead title={t('dash.hours')} />
              <div className="relative h-[230px]">
                <Empty show={filtered.length === 0} /><Suspense fallback={null}><HoursChart data={hours} t={t} anim={anim} mode={mode} /></Suspense>
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-muted">
                {CONTRACTORS.filter((c) => hours.some((h) => h.contractor === c.short)).map((c) => (
                  <li key={c.id} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: mode === 'light' ? c.light : c.color }} />{c.short}</li>
                ))}
              </ul>
            </Card>
            <Card i={2} className="p-5 sm:p-6 xl:col-span-5">
              <CardHead title={t('dash.expiring')} />
              <div className="relative h-[230px]">
                <Empty show={filtered.length === 0} /><Suspense fallback={null}><ExpiringChart data={exp} t={t} anim={anim} mode={mode} /></Suspense>
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-muted">
                <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: dc.induction }} />{t('dash.induction')}</li>
                <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: dc.medical }} />{t('dash.medical')}</li>
                <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: dc.licence }} />{t('dash.licence')}</li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
