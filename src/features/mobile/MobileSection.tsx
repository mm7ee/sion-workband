import { Icon, type IconName } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SCENARIOS, SEED, contractorById, fullName, workerById } from '@/data/generate';
import type { TapEvent } from '@/data/types';
import { siteMobile, useApp } from '@/store/useApp';
import { access } from '@/lib/permissions';
import { fmtTime } from '@/lib/format';
import { useNow } from '@/lib/hooks';
import { sfx } from '@/lib/audio';
import { Section } from '@/components/Section';
import { Phone } from '@/components/Phone';
import { Avatar } from '@/components/Avatar';
import { describeTap, toneColor } from '@/features/gate/describe';

type Screen = 'ready' | 'scanning' | 'result';

export function MobileSection() {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const role = useApp((s) => s.role);
  const siteId = useApp((s) => s.siteId);
  const offline = useApp((s) => s.offline);
  const queue = useApp((s) => s.queue);
  const bands = useApp((s) => s.bands);
  const bandAction = useApp((s) => s.bandAction);
  const toast = useApp((s) => s.toast);
  const now = useNow(30_000);
  const [screen, setScreen] = useState<Screen>('ready');
  const [event, setEvent] = useState<TapEvent | null>(null);
  const [blockedNow, setBlockedNow] = useState(false);
  const idx = useRef(0);
  const perm = access(role, 'bands');

  const scan = () => {
    if (screen === 'scanning') return;
    setScreen('scanning');
    setBlockedNow(false);
    sfx.click();
    const sc = SCENARIOS[idx.current++ % SCENARIOS.length];
    const id = SEED.scenarioWorkers[siteId][sc];
    window.setTimeout(() => {
      const e = useApp.getState().tap(id, { deviceId: siteMobile(siteId), silentFeed: true });
      setEvent(e);
      setScreen('result');
      if (e.result === 'denied') sfx.buzz();
      else sfx.chime();
    }, 1300);
  };

  const w = event ? workerById(event.workerId) : undefined;
  const d = event ? describeTap(event, bands[event.bandId], t, lang) : null;
  const band = w ? bands[useApp.getState().workers.find((x) => x.id === w.id)?.bandId ?? w.bandId] : undefined;

  const block = () => {
    if (!band) return;
    const r = bandAction(band.id, 'block', 'lost');
    if (r.ok) {
      setBlockedNow(true);
      toast(perm === 'request' ? t('life.requested') : `${t('mobile.blocked')} · ${band.id}`, perm === 'request' ? 'info' : 'err');
      sfx.buzz();
    }
  };

  const checks = w
    ? [
        { label: t('mobile.inducted'), ok: w.inductionDays >= 0 },
        { label: t('mobile.fit'), ok: w.medicalDays >= 0 && w.medicalFit },
        { label: t('mobile.licensed'), ok: w.licenceDays >= 0, warn: w.licenceDays <= 30 },
      ]
    : [];

  return (
    <Section id="mobile" eyebrow={t('mobile.eyebrow')} title={t('mobile.title')} sub={t('mobile.sub')}>
      <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr]">
        <Phone label={t('mobile.eyebrow')} time={fmtTime(now, lang, false)}>
          {/* app bar */}
          <div className="flex items-center justify-between px-5 pb-2 pt-1">
            <span className="font-display text-sm font-semibold text-white">WorkBand <span className="text-teal">Supervisor</span></span>
            <span className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${offline ? 'bg-red/20 text-red' : 'bg-green/15 text-green'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${offline ? 'bg-red' : 'bg-green'}`} />
              {offline ? t('app.offline') : t('app.online')}
            </span>
          </div>
          <div className="relative h-[470px] px-5">
            <AnimatePresence mode="wait">
              {screen !== 'result' || !w || !d ? (
                <motion.button key="scan" onClick={scan} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }} className="flex h-full w-full flex-col items-center justify-center gap-8 text-center" >
                  <div className="relative grid h-44 w-44 place-items-center">
                    {[0, 1, 2, 3].map((i) => (
                      <motion.span key={i} className="absolute inset-0 rounded-full border-2 border-teal" initial={{ scale: 0.4, opacity: 0.8 }} animate={{ scale: 1.25, opacity: 0 }} transition={{ repeat: Infinity, duration: screen === 'scanning' ? 0.9 : 2.4, delay: i * (screen === 'scanning' ? 0.22 : 0.6), ease: 'easeOut' }} />
                    ))}
                    <span className="grid h-24 w-24 place-items-center rounded-full bg-teal/15 ring-1 ring-teal/50">
                      <svg width="42" height="42" viewBox="0 0 24 24" className="text-teal" aria-hidden="true"><path d="M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                    </span>
                  </div>
                  <div>
                    <p className="font-display text-xl font-semibold text-white">{screen === 'scanning' ? t('mobile.scanning') : t('mobile.hold')}</p>
                    <p className="mt-1 font-mono text-[11px] text-white/60">{siteMobile(siteId)} · NFC</p>
                  </div>
                </motion.button>
              ) : (
                <motion.div key={event!.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 32 }} className="flex h-full flex-col gap-3 pt-2">
                  <p className="text-[11px] uppercase tracking-wider text-white/65">{t('mobile.result')}</p>
                  <div className="rounded-2xl bg-veil/[0.05] p-4 ring-1" style={{ boxShadow: `inset 0 0 0 1px ${toneColor[d.tone]}66` }}>
                    <div className="flex items-center gap-3">
                      <Avatar worker={w} size={48} ring={toneColor[d.tone]} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{fullName(w)}</p>
                        <p className="truncate text-xs text-white/65">{contractorById(w.contractorId).name}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-bold" style={{ color: toneColor[d.tone] }}>{d.headline}</p>
                    {d.reason && <p className="text-xs text-[#ff8c8f]">{d.reason}</p>}
                    {d.warning && <p className="text-xs text-amber"><Icon name="alert" size={11} className="-mt-0.5 mr-1 align-middle" />{d.warning}</p>}
                    <ul className="mt-3 space-y-1.5">
                      {checks.map((c) => (
                        <li key={c.label} className="flex items-center justify-between text-xs text-white/80">
                          {c.label}
                          <span className={c.ok ? (c.warn ? 'text-amber' : 'text-green') : 'text-red'}><Icon name={c.ok ? (c.warn ? 'alert' : 'check') : 'x'} size={12} strokeWidth={1.6} /></span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 font-mono text-[10px] text-white/60">{band?.id} · {event!.id.slice(-10)}</p>
                  </div>
                  <AnimatePresence>
                    {perm !== 'no' && band?.state === 'active' && !blockedNow && (
                      <motion.button initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} onClick={block} className="btn-danger w-full shrink-0 py-3">
                        <Icon name="lock" size={15} />
                        {perm === 'request' ? t('mobile.request') : t('mobile.block')}
                      </motion.button>
                    )}
                  </AnimatePresence>
                  {(blockedNow || band?.state === 'blocked') && <p className="rounded-xl bg-red/15 py-2.5 text-center text-sm font-semibold text-red"><Icon name="lock" size={13} className="-mt-0.5 mr-1.5 align-middle" />{t('mobile.blocked')}</p>}
                  <button onClick={() => setScreen('ready')} className="btn-ghost mt-auto w-full py-3 text-white">{t('mobile.again')}</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {/* offline queue counter */}
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl bg-veil/[0.06] px-4 py-2.5 text-xs text-white/80">
            <span className="inline-flex items-center gap-1.5"><Icon name="inbox" size={13} />{t('mobile.queue')}</span>
            <motion.span key={queue.length} initial={{ scale: 1.4, color: '#F28C28' }} animate={{ scale: 1, color: queue.length ? '#F28C28' : '#2BB673' }} className="font-mono font-semibold">
              {queue.length ? t('mobile.queueCount', { count: queue.length }) : t('mobile.synced')}
            </motion.span>
          </div>
        </Phone>
        <div className="max-w-xl space-y-4">
          {[
            ['tap', t('mobile.hold'), t('mobile.sub')],
            ['lock', t('mobile.block'), t('life.sub')],
            ['inbox', t('mobile.queue'), t('offline.sub')],
          ].map(([icon, title, body], i) => (
            <motion.div key={title} initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass flex gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Icon name={icon as IconName} size={22} strokeWidth={1.1} /></span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-1 text-sm text-ink-muted">{body}</p>
              </div>
            </motion.div>
          ))}
          <button className="btn-primary" onClick={scan}>{t('mobile.scan')}</button>
        </div>
      </div>
    </Section>
  );
}
