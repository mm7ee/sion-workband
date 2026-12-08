import { Icon } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEVICES, fullName, workerById } from '@/data/generate';
import { liveRng } from '@/data/rng';
import type { TapEvent } from '@/data/types';
import { ulid } from '@/data/ulid';
import { siteDevice, useApp } from '@/store/useApp';
import { setOfflineMode } from '@/lib/actions';
import { sfx } from '@/lib/audio';
import { fmtTime } from '@/lib/format';
import { useReducedMotion } from '@/lib/hooks';
import { Section } from '@/components/Section';
import { CountUp } from '@/components/CountUp';

/** scripted background traffic while the link is down: includes one retry duplicate and one double entry */
function useOfflineTraffic(offline: boolean) {
  const step = useRef(0);
  const conflictWorker = useRef<string | null>(null);
  useEffect(() => {
    if (!offline) return;
    step.current = 0;
    const id = window.setInterval(() => {
      const s = useApp.getState();
      if (!s.offline) return;
      const site = s.siteId;
      const pool = s.workers.filter((w) => w.siteId === site && s.bands[w.bandId]?.state === 'active' && w.medicalDays >= 0 && w.inductionDays >= 0 && w.licenceDays > 30);
      const k = step.current++;
      if (k > 14) return;
      const devices = DEVICES[site];
      if (k === 3 && s.queue.length) {
        // gate lost the ACK and retried: identical event ID + device ID + timestamp
        const prev = s.queue[s.queue.length - 1];
        s.enqueueRaw({ ...prev, retry: true });
        return;
      }
      if (k === 5 || k === 8) {
        // double entry: the same worker taps IN at two different gates with no OUT
        if (!conflictWorker.current || k === 5) conflictWorker.current = pool[liveRng.int(0, pool.length - 1)].id;
        const w = workerById(conflictWorker.current)!;
        const ts = Date.now();
        s.enqueueRaw({ id: ulid(ts), deviceId: devices[k === 5 ? 0 : 2], ts, workerId: w.id, bandId: s.workers.find((x) => x.id === w.id)!.bandId, siteId: site, direction: 'in', result: 'granted', level: 'surface', offline: true });
        return;
      }
      const w = pool[liveRng.int(0, pool.length - 1)];
      const present = s.presence[w.id] && s.presence[w.id] !== 'off';
      s.tap(w.id, { deviceId: devices[liveRng.int(0, devices.length - 1)], direction: present ? 'out' : 'in', silentFeed: true });
    }, 950);
    return () => window.clearInterval(id);
  }, [offline]);
}

function Cube({ e, dup, conflict }: { e: TapEvent; dup?: boolean; conflict?: boolean }) {
  return (
    <div className={`cube ${dup ? 'dup' : ''} ${conflict ? 'conf' : ''}`} title={`${e.id} · ${e.deviceId}`}>
      <i><Icon name="lock" size={13} strokeWidth={1.4} /></i>
      <i />
      <i />
    </div>
  );
}

const PATH = 'M 120 215 C 260 215, 300 80, 520 80'; // gate → cloud (viewBox 640x320)

export function OfflineSection() {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const siteId = useApp((s) => s.siteId);
  const offline = useApp((s) => s.offline);
  const queue = useApp((s) => s.queue);
  const lastSyncAt = useApp((s) => s.lastSyncAt);
  const report = useApp((s) => s.syncReport);
  const conflicts = useApp((s) => s.conflicts);
  const resolve = useApp((s) => s.resolveConflict);
  const reduced = useReducedMotion();
  const [streaming, setStreaming] = useState<{ e: TapEvent; dup: boolean; conflict: boolean; i: number }[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [live, setLive] = useState({ synced: 0, duplicates: 0, conflicts: 0 });
  const wasOffline = useRef(offline);
  const diagram = useRef<HTMLDivElement>(null);
  const [diagramScale, setDiagramScale] = useState(1);
  useEffect(() => {
    const el = diagram.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDiagramScale(el.clientWidth / 640));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useOfflineTraffic(offline);

  // restore link → stream cubes into the cloud in time order, then commit
  useEffect(() => {
    const prev = wasOffline.current;
    wasOffline.current = offline;
    if (!prev || offline) return;
    const s = useApp.getState();
    if (!s.queue.length) return;
    const plan = s.beginSync();
    const dupSet = new Set(plan.duplicates);
    const conflictIds = new Set(plan.conflicts.map((c) => c.events[1].id));
    setSyncing(true);
    setLive({ synced: 0, duplicates: 0, conflicts: 0 });
    sfx.whoosh();
    const gap = reduced ? 40 : 170;
    const items = plan.ordered.map((e, i) => ({ e, dup: dupSet.has(e), conflict: conflictIds.has(e.id) && !dupSet.has(e), i }));
    setStreaming(items);
    const timers = items.map((it, i) =>
      window.setTimeout(() => {
        setLive((l) => ({
          synced: l.synced + (it.dup ? 0 : 1),
          duplicates: l.duplicates + (it.dup ? 1 : 0),
          conflicts: l.conflicts + (it.conflict ? 1 : 0),
        }));
      }, 700 + i * gap),
    );
    const done = window.setTimeout(() => {
      useApp.getState().commitSync();
      setStreaming([]);
      setSyncing(false);
      sfx.chime();
    }, 900 + items.length * gap + 500);
    return () => {
      timers.forEach(window.clearTimeout);
      window.clearTimeout(done);
    };
  }, [offline, reduced]);

  const queueSorted = useMemo(() => queue.map((e, i) => ({ e, i })), [queue]);
  const openConflicts = conflicts.slice(0, 4);
  const counts = syncing ? live : report ? { synced: report.synced, duplicates: report.duplicates, conflicts: report.conflicts } : null;

  return (
    <Section id="offline" eyebrow={t('offline.eyebrow')} title={t('offline.title')} sub={t('offline.sub')}
      aside={
        <motion.button
          onClick={() => setOfflineMode(!offline)}
          whileTap={{ scale: 0.97 }}
          className={`relative flex items-center gap-4 rounded-2xl px-5 py-4 text-left transition-colors duration-300 ${offline ? 'bg-red/15 ring-1 ring-red/50' : 'bg-veil/[0.04] ring-1 ring-veil/10 hover:bg-veil/[0.07]'}`}
          aria-pressed={offline}
          data-tour="offline"
          aria-keyshortcuts="O"
        >
          <span className={`relative h-7 w-12 rounded-full transition-colors ${offline ? 'bg-red' : 'bg-veil/15'}`}>
            <motion.span className="absolute top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ left: offline ? 24 : 4 }} transition={{ type: 'spring', stiffness: 600, damping: 32 }} />
          </span>
          <span>
            <span className="block text-sm font-semibold">{offline ? t('offline.restore') : t('offline.toggle')}</span>
            <span className="block font-mono text-[11px] text-ink-faint">{offline ? <><Icon name="lock" size={10} className="-mt-0.5 mr-1 align-middle" />{t('offline.events', { count: queue.length })}</> : t('app.online')} · O</span>
          </span>
        </motion.button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-12">
        {/* link diagram */}
        <div ref={diagram} className={`glass relative min-h-[360px] overflow-hidden lg:col-span-8 ${offline ? 'shadow-[inset_0_0_120px_rgb(47_127_237/0.12)]' : ''}`}>
          <svg viewBox="0 0 640 320" className="h-auto w-full" role="img" aria-label={offline ? t('app.offline') : t('app.online')}>
            <defs>
              <linearGradient id="link" x1="0" x2="1">
                <stop offset="0" stopColor="#F28C28" />
                <stop offset="1" stopColor="#14A89B" />
              </linearGradient>
              <filter id="glow"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            {/* ground strata */}
            {[200, 240, 280].map((y, i) => (
              <path key={y} d={`M0 ${y} Q 160 ${y - 12 + i * 6} 320 ${y + 4} T 640 ${y - 6}`} fill="none" style={{ stroke: 'rgb(var(--veil) / 0.07)' }} />
            ))}
            {/* the link */}
            {offline ? (
              <g style={{ animation: reduced ? undefined : 'flicker 1.4s linear 1 forwards' }}>
                <path d="M 120 215 C 200 215, 250 180, 300 150" fill="none" stroke="#E5484D" strokeWidth="2.5" strokeDasharray="4 7" opacity="0.6" />
                <path d="M 340 128 C 400 90, 450 80, 520 80" fill="none" stroke="#E5484D" strokeWidth="2.5" strokeDasharray="4 7" opacity="0.4" />
                <g transform="translate(320 140)"><path d="M-9 -9 9 9 M9 -9 -9 9" stroke="#E5484D" strokeWidth="3" strokeLinecap="round" /></g>
              </g>
            ) : (
              <g>
                <path d={PATH} fill="none" stroke="url(#link)" strokeWidth="2.5" filter="url(#glow)" />
                {!reduced && (
                  <>
                    <path d={PATH} pathLength={100} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="6 100" style={{ animation: `dashflow ${syncing ? 0.7 : 2.4}s linear infinite` }} />
                  </>
                )}
              </g>
            )}
            {/* gate / edge agent */}
            <g transform="translate(120 215)">
              <circle r="34" fill="rgb(242 140 40 / 0.12)" stroke="#F28C28" strokeWidth="1.5" />
              <rect x="-11" y="-20" width="22" height="34" rx="5" fill="#13294a" stroke="#F28C28" />
              <circle cy="5" r="5" fill="none" stroke={offline ? '#7B61FF' : '#2BB673'} strokeWidth="2" />
              <text y="56" textAnchor="middle" style={{ fill: 'rgb(var(--ink))' }} fontSize="13" fontWeight="600">{t('offline.gate')}</text>
              <text y="72" textAnchor="middle" style={{ fill: 'rgb(var(--ink-faint))' }} fontSize="10" fontFamily="JetBrains Mono Variable">{siteDevice(siteId)}</text>
            </g>
            {/* cloud */}
            <g transform="translate(520 80)" opacity={offline ? 0.45 : 1} style={{ transition: 'opacity .4s' }}>
              <circle r="44" fill="rgb(20 168 155 / 0.1)" stroke="#14A89B" strokeWidth="1.5" />
              <path d="M-22 8h40a12 12 0 0 0-2-24 16 16 0 0 0-30-4 12 12 0 0 0-8 28z" fill="#14A89B" opacity="0.9" />
              <text y="66" textAnchor="middle" style={{ fill: 'rgb(var(--ink))' }} fontSize="13" fontWeight="600">{t('offline.cloud')}</text>
              <text y="82" textAnchor="middle" style={{ fill: 'rgb(var(--ink-faint))' }} fontSize="10" fontFamily="JetBrains Mono Variable">{t('offline.cloudSub')}</text>
            </g>
          </svg>
          {/* streaming cubes, following the same bezier via CSS offset-path */}
          <div className="pointer-events-none absolute left-0 top-0 h-[320px] w-[640px]" style={{ transform: `scale(${diagramScale})`, transformOrigin: '0 0' }}>
            <div className="relative h-full w-full">
              {streaming.map((it) => (
                <motion.div
                  key={`${it.e.id}-${it.i}`}
                  className="absolute left-0 top-0"
                  style={{ offsetPath: `path('${PATH}')`, offsetRotate: '0deg' }}
                  initial={{ offsetDistance: '0%', opacity: 0 }}
                  animate={{ offsetDistance: it.dup ? ['0%', '45%', '45%'] : '100%', opacity: it.dup ? [0, 1, 0] : [0, 1, 1, 0] }}
                  transition={{ delay: 0.25 + it.i * (reduced ? 0.04 : 0.17), duration: reduced ? 0.2 : 0.75, ease: 'easeInOut' }}
                >
                  <div style={{ transform: 'translate(-50%,-50%)' }}>
                    <Cube e={it.e} dup={it.dup} conflict={it.conflict} />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          {/* local queue */}
          <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:w-[52%]">
            <div className="rounded-xl bg-navy-950/70 p-3 hairline backdrop-blur">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold"><Icon name="inbox" size={13} />{t('offline.queue')}</span>
                <span className="font-mono text-orange">{queue.length}</span>
              </div>
              <div className="flex min-h-[34px] flex-wrap-reverse gap-1.5" style={{ perspective: 400 }}>
                <AnimatePresence>
                  {queueSorted.map(({ e, i }) => (
                    <motion.div key={`${e.id}-${i}`} layout initial={{ opacity: 0, y: -24, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }} transition={{ type: 'spring', stiffness: 520, damping: 26 }} className="relative">
                      <Cube e={e} dup={e.retry} />
                      {e.retry && <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[8px] text-amber">{t('offline.retry')}</span>}
                    </motion.div>
                  ))}
                </AnimatePresence>
                {queue.length === 0 && <span className="text-[11px] text-ink-faint">{syncing ? t('offline.syncing') : t('offline.queueEmpty')}</span>}
              </div>
            </div>
          </div>
          <AnimatePresence>
            {offline && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute left-4 top-4 flex flex-col gap-1.5">
                <span className="rounded-full bg-violet/20 px-2.5 py-1 font-mono text-[11px] text-violet">{t('gate.cached', { time: fmtTime(lastSyncAt, lang, false) })}</span>
                <span className="text-[11px] text-ink-faint">{t('offline.tapHint')}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* reconciliation + inbox */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="glass p-5" aria-live="polite">
            <h3 className="mb-4 text-sm font-semibold">{t('offline.reconcile')}</h3>
            {counts ? (
              <ul className="space-y-2.5">
                <li className="flex items-baseline gap-3"><CountUp value={counts.synced} className="w-10 font-display text-3xl font-semibold text-green" duration={0.3} /><span className="text-sm text-ink-muted">{t('offline.synced')}</span></li>
                <li className="flex items-baseline gap-3"><CountUp value={counts.duplicates} className="w-10 font-display text-3xl font-semibold text-amber" duration={0.3} /><span className="text-sm text-ink-muted">{counts.duplicates === 1 ? t('offline.duplicates') : t('offline.duplicates_plural')}</span></li>
                <li className="flex items-baseline gap-3"><CountUp value={counts.conflicts} className="w-10 font-display text-3xl font-semibold text-violet" duration={0.3} /><span className="text-sm text-ink-muted">{counts.conflicts === 1 ? t('offline.conflicts') : t('offline.conflicts_plural')}</span></li>
              </ul>
            ) : (
              <p className="text-sm text-ink-faint">{offline ? <><Icon name="lock" size={13} className="-mt-0.5 mr-1.5 align-middle" />{t('offline.events', { count: queue.length })}</> : '—'}</p>
            )}
            <p className="mt-4 border-t border-veil/5 pt-3 font-mono text-[10.5px] leading-relaxed text-ink-faint">{t('offline.rules')}</p>
          </div>
          <div className="glass flex-1 p-5" data-tour="inbox">
            <h3 className="mb-3 flex items-center justify-between text-sm font-semibold">
              {t('offline.inbox')}
              {conflicts.some((c) => !c.resolved) && <span className="rounded-full bg-violet/25 px-2 font-mono text-[11px] text-violet">{conflicts.filter((c) => !c.resolved).length}</span>}
            </h3>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {openConflicts.map((c) => {
                  const w = workerById(c.workerId);
                  return (
                    <motion.li key={c.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: c.resolved ? 0.5 : 1, x: 0 }} className="rounded-xl bg-violet/[0.08] p-3 ring-1 ring-violet/25">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-violet"><Icon name="syncWarn" size={13} />{t('offline.doubleEntry')}</span>
                        <span className="font-mono text-ink-faint">{c.id}</span>
                      </div>
                      <p className="mt-1 text-[13px] text-ink-muted">
                        {t('offline.doubleEntryDesc', { name: w ? fullName(w) : c.workerId, a: `${c.events[0].deviceId} ${fmtTime(c.events[0].ts, lang)}`, b: `${c.events[1].deviceId} ${fmtTime(c.events[1].ts, lang)}` })}
                      </p>
                      <button disabled={c.resolved} onClick={() => resolve(c.id)} className="btn-ghost mt-2 px-3 py-1 text-xs">
                        {c.resolved ? <><Icon name="check" size={12} />{t('offline.resolved')}</> : t('offline.resolve')}
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
              {conflicts.length === 0 && <li className="text-sm text-ink-faint">{t('offline.inboxEmpty')}</li>}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  );
}
