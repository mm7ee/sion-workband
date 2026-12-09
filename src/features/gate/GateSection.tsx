import { Icon, type IconName } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { READER_MODEL, SCENARIOS, SEED, contractorById, fullName, workerById, type Scenario } from '@/data/generate';
import type { TapEvent } from '@/data/types';
import { siteDevice, useApp } from '@/store/useApp';
import { useInView, useIsMobile, useReducedMotion } from '@/lib/hooks';
import { fmtTime } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { Section } from '@/components/Section';
import { Avatar } from '@/components/Avatar';
import { Ripple } from '@/components/Ripple';
import type { GatePhase } from '@/scenes/GateScene';
import { describeTap, toneColor } from './describe';
import { EventFeed } from './EventFeed';

const GateScene = lazy(() => import('@/scenes/GateScene'));

const scenarioIcon: Record<Scenario, { name: IconName; tone: string }> = {
  valid: { name: 'checkCircle', tone: 'text-green' },
  medical: { name: 'ban', tone: 'text-red' },
  blocked: { name: 'lock', tone: 'text-red' },
  licence: { name: 'alert', tone: 'text-amber' },
};

function ReaderScreen({ phase, event }: { phase: GatePhase; event: TapEvent | null }) {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const bands = useApp((s) => s.bands);
  const w = event ? workerById(event.workerId) : undefined;
  const d = event ? describeTap(event, bands[event.bandId], t, lang) : null;
  return (
    <div style={{ width: 210, height: 250, fontFamily: 'Inter Variable, system-ui' }} className="flex flex-col items-center justify-center gap-2 overflow-hidden rounded-md p-3 text-center text-white">
      {phase !== 'result' || !d || !w ? (
        <>
          <div className="relative grid h-16 w-16 place-items-center text-teal">
            <Ripple color="#14A89B" />
            <svg width="30" height="30" viewBox="0 0 24 24"><path d="M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </div>
          <p className="text-[13px] leading-tight text-white/80">{phase === 'approach' ? '…' : t('gate.idle')}</p>
        </>
      ) : (
        <>
          <div className="text-[11px] font-bold tracking-[0.12em]" style={{ color: toneColor[d.tone] }}>{d.headline}</div>
          <Avatar worker={w} size={54} ring={toneColor[d.tone]} />
          <div className="text-[15px] font-semibold leading-tight">{fullName(w)}</div>
          <div className="text-[11px] text-white/60">{contractorById(w.contractorId).name}</div>
          {d.access && <div className="rounded bg-veil/10 px-2 py-0.5 text-[11px]">{d.access}</div>}
          {d.reason && <div className="text-[11px] font-semibold leading-tight text-[#ff8c8f]">{d.reason}</div>}
          {d.warning && <div className="text-[11px] font-semibold leading-tight text-[#F2C94C]"><Icon name="alert" size={11} className="-mt-0.5 mr-1 align-middle" />{d.warning}</div>}
        </>
      )}
    </div>
  );
}

export function GateSection() {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const siteId = useApp((s) => s.siteId);
  const scenario = useApp((s) => s.scenario);
  const setScenario = useApp((s) => s.setScenario);
  const tapRequest = useApp((s) => s.tapRequest);
  const requestTap = useApp((s) => s.requestTap);
  const offline = useApp((s) => s.offline);
  const lastSyncAt = useApp((s) => s.lastSyncAt);
  const workers = useApp((s) => s.workers);
  const bands = useApp((s) => s.bands);
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const [viewRef, inView] = useInView<HTMLDivElement>('600px');
  // create the WebGL scene only once the stage first comes near the viewport (not at sign-in)
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (inView) setArmed(true);
  }, [inView]);
  const [phase, setPhase] = useState<GatePhase>('idle');
  const [event, setEvent] = useState<TapEvent | null>(null);
  const [nonce, setNonce] = useState(0);
  const timers = useRef<number[]>([]);

  // gate controller: approach → decide (store.tap) → result → idle
  useEffect(() => {
    if (!tapRequest) return;
    timers.current.forEach(window.clearTimeout);
    setPhase('approach');
    setNonce((n) => n + 1);
    sfx.click();
    timers.current = [
      window.setTimeout(() => {
        const e = useApp.getState().tap(tapRequest.workerId);
        setEvent(e);
        setPhase('result');
        if (e.result === 'granted') sfx.chime();
        else if (e.result === 'warning') sfx.warn();
        else sfx.buzz();
      }, reduced ? 150 : 620),
      window.setTimeout(() => setPhase('idle'), reduced ? 3000 : 3600),
    ];
  }, [tapRequest, reduced]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const carousel = useMemo(() => {
    const sw = SEED.scenarioWorkers[siteId];
    const featured = SCENARIOS.map((sc) => ({ id: sw[sc], scenario: sc as Scenario | null }));
    const extra = workers.filter((w) => w.siteId === siteId && !Object.values(sw).includes(w.id)).slice(4, 12).map((w) => ({ id: w.id, scenario: null }));
    return [...featured, ...extra];
  }, [siteId, workers]);

  const w = event ? workerById(event.workerId) : undefined;
  const d = event ? describeTap(event, bands[event.bandId], t, lang) : null;
  const resultColor = d ? toneColor[d.tone] : '#2F7FED';

  return (
    <Section id="gate" eyebrow={t('gate.eyebrow')} title={t('gate.title')} sub={t('gate.sub')}>
      <div className="grid gap-4 lg:grid-cols-12">
        {/* 3D stage */}
        <div ref={viewRef} className="glass relative h-[460px] overflow-hidden lg:col-span-7 lg:h-[560px]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,rgb(20_168_155/0.12),transparent_65%)]" />
          <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-sm text-ink-faint">…</div>}>
            {armed && <GateScene
              phase={phase}
              led={resultColor}
              granted={event?.result !== 'denied'}
              nonce={nonce}
              active={inView}
              reduced={reduced}
              mobile={mobile}
              offline={offline}
              screen={<ReaderScreen phase={phase} event={event} />}
            />}
          </Suspense>
          <div className="absolute left-4 right-4 top-4 flex flex-wrap items-start justify-between gap-3">
            <div className="seg" role="radiogroup" aria-label={t('gate.scenario')}>
              {SCENARIOS.map((sc) => (
                <button key={sc} role="radio" aria-checked={scenario === sc} onClick={() => setScenario(sc)} className={`relative rounded-full px-3 py-1.5 text-xs font-medium ${scenario === sc ? 'text-onaccent' : 'text-ink-muted hover:text-ink'}`}>
                  {scenario === sc && <motion.span layoutId="scenario-pill" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                  <span className="relative inline-flex items-center gap-1.5"><Icon name={scenarioIcon[sc].name} size={14} className={scenario === sc ? '' : scenarioIcon[sc].tone} />{t(`gate.scenarios.${sc}`)}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col items-end gap-1.5 font-mono text-[11px] text-ink-faint">
              <span className="rounded-full bg-navy-950/60 px-2 py-0.5 hairline">{t('gate.reader')} · {siteDevice(siteId)} · {READER_MODEL[siteDevice(siteId)]}</span>
              <AnimatePresence>
                {offline && (
                  <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-full bg-violet/20 px-2 py-0.5 text-violet">
                    {t('gate.cached', { time: fmtTime(lastSyncAt, lang, false) })}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
            <button
              className="btn-primary relative px-7 py-3 text-base"
              onClick={() => requestTap()}
              data-tour="tap"
              aria-keyshortcuts="T"
            >
              <span className="relative grid h-5 w-5 place-items-center">
                <Ripple color="rgb(7 20 40)" rings={2} duration={1.8} />
                <span className="h-2 w-2 rounded-full bg-navy-950" />
              </span>
              {t('gate.tap')}
              <kbd className="rounded bg-navy-950/20 px-1.5 font-mono text-[11px]">T</kbd>
            </button>
            <button
              className="btn-ghost glass-strong"
              onClick={() => {
                const sc = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
                setScenario(sc);
                requestTap(SEED.scenarioWorkers[siteId][sc]);
              }}
            >
              <Icon name="dice" size={16} />
              {t('gate.random')}
            </button>
          </div>
        </div>

        {/* result + feed */}
        <div className="flex min-h-[460px] flex-col gap-4 lg:col-span-5 lg:h-[560px]">
          <div className="glass relative overflow-hidden p-5" aria-live="assertive" aria-atomic="true">
            <motion.div className="pointer-events-none absolute inset-0" animate={{ background: `radial-gradient(circle at 15% 20%, ${resultColor}33, transparent 60%)` }} transition={{ duration: 0.35 }} />
            <AnimatePresence mode="wait">
              {event && w && d && phase !== 'approach' ? (
                <motion.div key={event.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="relative">
                  <span className="sr-only">{t('gate.ariaResult', { name: fullName(w), result: d.headline })}</span>
                  <div className="flex items-center gap-4">
                    <Avatar worker={w} size={56} ring={resultColor} />
                    <div className="min-w-0">
                      <p className="font-display text-xl font-semibold leading-tight">{fullName(w)}</p>
                      <p className="text-sm text-ink-muted">{contractorById(w.contractorId).name} · {w.trade}</p>
                    </div>
                  </div>
                  <p className="mt-4 font-display text-lg font-bold tracking-wide" style={{ color: resultColor }}>
                    <Icon name={d.tone === 'err' ? 'ban' : 'checkCircle'} size={20} strokeWidth={1.3} className="-mt-1 mr-2 align-middle" />{d.headline}{d.access && <span className="font-medium text-ink"> · {d.access}</span>}
                  </p>
                  {d.reason && <p className="mt-1 text-sm font-medium text-red">{d.reason}</p>}
                  {d.warning && <p className="mt-2 rounded-lg bg-amber/10 px-3 py-2 text-sm font-medium text-amber"><Icon name="alert" size={14} className="-mt-0.5 mr-1.5 align-middle" />{d.warning}</p>}
                  {d.alert && <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-orange"><Icon name="mail" size={13} />{t('gate.alertQueued')}</p>}
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11px] text-ink-faint">
                    <dt>event</dt><dd className="truncate text-ink-muted">{event.id}</dd>
                    <dt>device</dt><dd className="text-ink-muted">{event.deviceId}</dd>
                    <dt>band</dt><dd className="text-ink-muted">{event.bandId}</dd>
                    <dt>ts</dt><dd className="text-ink-muted">{new Date(event.ts).toISOString()}</dd>
                    {event.offline && (<><dt>mode</dt><dd className="text-orange"><Icon name="lock" size={11} className="-mt-0.5 mr-1 align-middle" />{t('gate.queued')}</dd></>)}
                  </dl>
                </motion.div>
              ) : (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative flex items-center gap-4 py-6">
                  <span className="relative grid h-12 w-12 place-items-center text-accent"><Ripple /><span className="h-3 w-3 rounded-full bg-orange" /></span>
                  <p className="text-ink-muted">{phase === 'approach' ? '…' : t('gate.idle')}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <EventFeed />
        </div>
      </div>

      {/* worker carousel */}
      <div className="mt-6">
        <p className="mb-3 text-sm text-ink-muted">{t('gate.pickWorker')}</p>
        <ul className="scroll-thin -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3">
          {carousel.map(({ id, scenario: sc }, i) => {
            const cw = workerById(id);
            if (!cw) return null;
            return (
              <motion.li key={id} className="snap-start" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }}>
                <button
                  onClick={() => {
                    if (sc) setScenario(sc);
                    requestTap(id);
                  }}
                  className={`glass group flex w-56 items-center gap-3 p-3 text-left transition-transform duration-200 hover:-translate-y-1 ${tapRequest?.workerId === id ? 'ring-1 ring-accent' : ''}`}
                >
                  <Avatar worker={cw} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{fullName(cw)}</span>
                    <span className="block truncate text-xs text-ink-faint">{contractorById(cw.contractorId).short} · <span className="font-mono">{cw.bandId}</span></span>
                    {sc && <span className="mt-1 flex items-center gap-1 text-[11px] text-ink-muted"><Icon name={scenarioIcon[sc].name} size={12} className={scenarioIcon[sc].tone} />{t(`gate.scenarios.${sc}`)}</span>}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
