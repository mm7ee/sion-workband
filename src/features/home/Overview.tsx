import { lazy, Suspense, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@/components/icons/Icon';
import { CountUp } from '@/components/CountUp';
import { Logo } from '@/components/Logo';
import { Ripple } from '@/components/Ripple';
import { NAV_ITEMS, type ModuleTag } from '@/components/shell/navItems';
import { EventFeed } from '@/features/gate/EventFeed';
import { useTour } from '@/features/tour/tourStore';
import { siteById } from '@/data/generate';
import { fmtDate } from '@/lib/format';
import { useAfterPaint, useInView, useIsMobile, useReducedMotion } from '@/lib/hooks';
import { navigate } from '@/lib/nav';
import { canSee, ROLE_PERSON } from '@/lib/permissions';
import { useApp, useHeadcount } from '@/store/useApp';

const HeroScene = lazy(() => import('@/scenes/HeroScene'));

const TAG_STYLE: Record<ModuleTag, string> = {
  '3d': 'bg-orange/15 text-orange',
  live: 'bg-green/15 text-green',
  interactive: 'bg-accent/15 text-accent',
  mobile: 'bg-teal/15 text-teal',
  reports: 'bg-amber/15 text-amber',
  technical: 'bg-veil/10 text-ink-muted',
};

const rise = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay: 0.04 * i, ease: [0.2, 0.8, 0.2, 1] } });

function Stat({ i, icon, label, value, sub, tone }: { i: number; icon: IconName; label: string; value: number | string; sub: string; tone: string }) {
  return (
    <motion.div {...rise(i)} className="glass p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-ink-muted">{label}</span>
        <span className={`grid h-8 w-8 place-items-center rounded-lg ${tone}`}><Icon name={icon} size={15} /></span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
        {typeof value === 'number' ? <CountUp value={value} duration={0.6} /> : value}
      </p>
      <p className="mt-1 truncate text-xs text-ink-faint">{sub}</p>
    </motion.div>
  );
}

function Banner({ ready }: { ready: boolean }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const progress = useRef(0);
  const [ref, inView] = useInView<HTMLDivElement>('0px');
  const painted = useAfterPaint();
  const chips = [t('hero.kpiPilot'), t('hero.kpiMilestones'), t('hero.kpiSupport'), t('hero.kpiLang')];
  return (
    <motion.section {...rise(1)} aria-labelledby="hero-title" className="relative h-[360px] overflow-hidden rounded-[calc(var(--radius)+4px)] bg-navy-900/40 hairline sm:h-[400px]">
      <div ref={ref} className="absolute inset-0">
        <Suspense
          fallback={
            <div className="absolute inset-0 grid place-items-center md:pl-[45%]">
              <div className="relative grid h-44 w-44 place-items-center text-orange">
                <Ripple color="#F28C28" />
                <Logo size={120} />
              </div>
            </div>
          }
        >
          {ready && painted && <HeroScene progress={progress} active={inView} reduced={reduced} mobile={mobile} />}
        </Suspense>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-950/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy-950/70 to-transparent md:hidden" />
      <div className="relative flex h-full max-w-xl flex-col justify-end p-6 sm:p-8 md:justify-center lg:p-10">
        <p className="eyebrow mb-3 flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-orange pulse-dot" />{t('hero.eyebrow')}</p>
        <h2 id="hero-title" className="font-display text-3xl font-semibold leading-[1.02] tracking-tight sm:text-4xl lg:text-[2.75rem]">
          {t('hero.title1')}
          <span className="mt-1 block bg-gradient-to-r from-teal via-[rgb(var(--hero-mid))] to-orange bg-clip-text text-transparent">{t('hero.title2')}</span>
        </h2>
        <p className="mt-4 hidden max-w-lg text-[15px] text-ink-muted sm:block">{t('hero.sub')}</p>
        <ul className="mt-5 hidden flex-wrap gap-2 md:flex" aria-label={t('shell.highlights')}>
          {chips.map((k) => <li key={k} className="glass !rounded-full px-3 py-1 font-mono text-[11px] text-ink-muted">{k}</li>)}
        </ul>
      </div>
    </motion.section>
  );
}

export function Overview({ ready }: { ready: boolean }) {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const lang = useApp((s) => s.lang);
  const siteId = useApp((s) => s.siteId);
  const alerts = useApp((s) => s.alerts.length);
  const offline = useApp((s) => s.offline);
  const queued = useApp((s) => s.queue.length);
  const requestTap = useApp((s) => s.requestTap);
  const startTour = useTour((s) => s.start);
  const hc = useHeadcount();
  const site = siteById(siteId);
  const first = ROLE_PERSON[role].name.split(' ')[0];
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    return t(h < 12 ? 'shell.greeting.morning' : h < 18 ? 'shell.greeting.afternoon' : 'shell.greeting.evening', { name: first });
  }, [t, first]);
  const modules = NAV_ITEMS.filter((m) => canSee(role, m.id));
  const gate = canSee(role, 'gate');

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-8 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      {/* page header */}
      <motion.div {...rise(0)} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow mb-2">{fmtDate(Date.now(), lang)} · {site.name}</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.1rem]">{greeting}</h1>
          <p className="mt-1.5 text-ink-muted">{t('shell.overviewSub', { site: site.name })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {gate && (
            <button type="button" className="btn-ghost" onClick={() => { navigate('gate'); requestTap(); }}>
              <Icon name="tap" size={15} />{t('shell.quick.tap')}
            </button>
          )}
          <button type="button" className="btn-primary" onClick={startTour}>
            <Icon name="play" size={12} strokeWidth={2} />{t('shell.quick.tour')}
          </button>
        </div>
      </motion.div>

      <Banner ready={ready} />

      {/* live numbers */}
      <section aria-label={t('shell.liveNumbers')} className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat i={2} icon="users" label={t('shell.kpi.onSite')} value={hc.onSite} sub={site.name} tone="bg-teal/15 text-teal" />
        <Stat i={3} icon="down" label={t('shell.kpi.underground')} value={hc.underground} sub={t('shell.kpi.undergroundSub')} tone="bg-orange/15 text-orange" />
        <Stat i={4} icon="bell" label={t('shell.kpi.alerts')} value={alerts} sub={t('shell.kpi.alertsSub')} tone="bg-amber/15 text-amber" />
        <Stat
          i={5}
          icon={offline ? 'wifiOff' : 'sync'}
          label={t('shell.kpi.sync')}
          value={offline ? t('app.offline') : t('app.online')}
          sub={offline ? t('shell.kpi.queued', { n: queued }) : t('shell.kpi.syncSub')}
          tone={offline ? 'bg-red/15 text-red' : 'bg-green/15 text-green'}
        />
      </section>

      {/* modules + activity */}
      <div className="grid gap-6 xl:grid-cols-3">
        <section aria-labelledby="explore-title" className="xl:col-span-2">
          <div className="mb-4">
            <h2 id="explore-title" className="font-display text-lg font-semibold text-ink">{t('shell.explore')}</h2>
            <p className="text-sm text-ink-muted">{t('shell.exploreSub')}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {modules.map((m, i) => (
              <motion.li key={m.id} {...rise(6 + i)}>
                <button
                  type="button"
                  onClick={() => navigate(m.id)}
                  data-module={m.id}
                  className="glass group flex h-full w-full flex-col p-5 text-left transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.35),0_20px_40px_-24px_rgb(0_0_0/0.6)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/[0.12] text-accent transition-colors group-hover:bg-accent group-hover:text-onaccent">
                      <Icon name={m.icon} size={18} />
                    </span>
                    <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${TAG_STYLE[m.tag]}`}>{t(`shell.tags.${m.tag}`)}</span>
                  </div>
                  <h3 className="mt-4 font-display text-[15px] font-semibold text-ink">{t(`shell.pages.${m.id}`)}</h3>
                  <p className="mt-1 flex-1 text-[13px] leading-relaxed text-ink-muted">{t(`shell.desc.${m.id}`)}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent">
                    {t('shell.open')}
                    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
                  </span>
                </button>
              </motion.li>
            ))}
          </ul>
        </section>

        <motion.section {...rise(8)} aria-labelledby="activity-title" className="flex flex-col">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 id="activity-title" className="font-display text-lg font-semibold text-ink">{t('shell.activity')}</h2>
              <p className="text-sm text-ink-muted">{t('shell.activitySub')}</p>
            </div>
            {gate && <button type="button" onClick={() => navigate('gate')} className="text-[13px] font-semibold text-accent hover:underline">{t('shell.viewAll')}</button>}
          </div>
          <div className="flex h-[520px] flex-col xl:h-0 xl:min-h-[440px] xl:flex-1">
            <EventFeed limit={10} />
          </div>
        </motion.section>
      </div>
    </div>
  );
}
