import { Icon } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SEED, workerById } from '@/data/generate';
import { useApp } from '@/store/useApp';
import { scrollToSection } from '@/lib/scroll';
import { setLanguage, setOfflineMode, switchRole } from '@/lib/actions';
import { useTour } from './tourStore';
import { ALERT_ROLES, canSee } from '@/lib/permissions';

interface Cue { at: number; run: () => void }
interface Step { section: string; duration: number; cues: Cue[]; caption: number; adminOnly?: boolean }

const S = () => useApp.getState();
const click = (sel: string) => (document.querySelector(sel) as HTMLElement | null)?.click();

/** ~90 s scripted walkthrough. Each step scrolls to a section and fires timed cues. */
function buildSteps(): Step[] {
  const role = S().role;
  return allSteps().map((s, caption) => ({ ...s, caption })).filter((s) => (s.section === 'hero' || canSee(role, s.section)) && (s.section !== 'alerts' || ALERT_ROLES.includes(role)) && (!s.adminOnly || role === 'admin'));
}

function allSteps(): Omit<Step, 'caption'>[] {
  const sw = () => SEED.scenarioWorkers[S().siteId];
  return [
    { section: 'hero', duration: 6000, cues: [] },
    { section: 'gate', duration: 7000, cues: [{ at: 1400, run: () => { S().setScenario('valid'); S().requestTap(sw().valid); } }] },
    { section: 'gate', duration: 6000, cues: [{ at: 600, run: () => { S().setScenario('medical'); S().requestTap(sw().medical); } }] },
    { section: 'gate', duration: 6000, cues: [{ at: 600, run: () => { S().setScenario('blocked'); S().requestTap(sw().blocked); } }] },
    { section: 'offline', duration: 8000, cues: [{ at: 1400, run: () => setOfflineMode(true) }] },
    { section: 'offline', duration: 9000, cues: [{ at: 2500, run: () => { S().setScenario('valid'); S().requestTap(sw().valid); } }] },
    { section: 'offline', duration: 8500, cues: [{ at: 600, run: () => setOfflineMode(false) }] },
    { section: 'dashboard', duration: 8000, cues: [{ at: 2800, run: () => S().setLevelFilter('L3') }, { at: 7600, run: () => S().setLevelFilter(null) }] },
    { section: 'register', duration: 7000, cues: [{ at: 1500, run: () => S().selectWorker(sw().licence) }, { at: 6600, run: () => S().selectWorker(null) }] },
    {
      section: 'lifecycle', duration: 8000, cues: [
        { at: 900, run: () => { const w = S().workers.find((x) => x.siteId === S().siteId && x.id.endsWith('-012')); if (w) S().selectBand(w.bandId); } },
        { at: 2000, run: () => click('[data-action=replace]') },
        { at: 3000, run: () => click('[data-confirm]') },
      ],
    },
    { section: 'lifecycle', duration: 7000, adminOnly: true, cues: [{ at: 500, run: () => switchRole('contractor') }, { at: 6600, run: () => switchRole('admin') }] },
    { section: 'alerts', duration: 7500, cues: [{ at: 1500, run: () => { const w = workerById('W-ZM-005'); if (w) S().pushAlert({ kind: 'medicalExpiry', workerId: w.id, days: 7, channel: 'chat' }); } }, { at: 3000, run: () => setLanguage('fr') }, { at: 6800, run: () => setLanguage('en') }] },
    { section: 'architecture', duration: 8000, cues: [] },
  ];
}

export function Tour() {
  const { t } = useTranslation();
  const { running, paused, step, stop, setPaused, setStep } = useTour();
  const steps = useRef<Step[]>(buildSteps());
  const [elapsed, setElapsed] = useState(0);
  const fired = useRef<Set<string>>(new Set());
  const captions = t('tour.captions', { returnObjects: true }) as string[];

  // reset demo state when a tour starts
  useEffect(() => {
    if (!running) return;
    steps.current = buildSteps();
    fired.current.clear();
    if (S().offline) setOfflineMode(false);
    S().selectWorker(null);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    setElapsed(0);
    const id = steps.current[step].section;
    scrollToSection(id, { duration: 1.1, offset: id === 'hero' ? 0 : 90 });
  }, [running, step]);

  const elapsedRef = useRef(0);
  useEffect(() => {
    elapsedRef.current = 0;
  }, [step, running]);

  useEffect(() => {
    if (!running || paused) return;
    const id = window.setInterval(() => {
      const cur = steps.current[step];
      const next = elapsedRef.current + 100;
      elapsedRef.current = next;
      cur.cues.forEach((c, i) => {
        const key = `${step}:${i}`;
        if (next >= c.at && !fired.current.has(key)) {
          fired.current.add(key);
          c.run();
        }
      });
      setElapsed(next);
      if (next >= cur.duration) {
        window.clearInterval(id);
        if (step + 1 >= steps.current.length) stop();
        else setStep(step + 1);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [running, paused, step, stop, setStep]);

  const skip = () => {
    // fire remaining cues of the current step so the story stays consistent
    steps.current[step].cues.forEach((c, i) => {
      const key = `${step}:${i}`;
      if (!fired.current.has(key)) { fired.current.add(key); c.run(); }
    });
    if (step + 1 >= steps.current.length) stop();
    else setStep(step + 1);
  };

  const total = steps.current.reduce((s, x) => s + x.duration, 0);
  const done = steps.current.slice(0, step).reduce((s, x) => s + x.duration, 0) + Math.min(elapsed, steps.current[step]?.duration ?? 0);

  return (
    <AnimatePresence>
      {running && (
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} className="fixed inset-x-0 bottom-20 z-[90] mx-auto w-[min(94vw,860px)] sm:bottom-6" role="region" aria-label={t('tour.play')}>
          <div className="glass-strong overflow-hidden !rounded-2xl">
            <div className="h-1 bg-veil/10"><div className="h-full bg-gradient-to-r from-teal to-orange transition-[width] duration-100 ease-linear" style={{ width: `${(done / total) * 100}%` }} /></div>
            <div className="flex items-center gap-4 px-5 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange font-mono text-xs font-bold text-onaccent">{step + 1}</span>
              <AnimatePresence mode="wait">
                <motion.p key={`${step}-${steps.current[step]?.caption}`} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.25 }} className="flex-1 font-display text-base font-medium leading-snug sm:text-lg" aria-live="polite">
                  {captions[steps.current[step]?.caption ?? 0]}
                </motion.p>
              </AnimatePresence>
              <div className="flex shrink-0 gap-1.5">
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setPaused(!paused)}>{paused ? <><Icon name="play" size={12} />{t('tour.resume')}</> : <><Icon name="pause" size={12} />{t('tour.pause')}</>}</button>
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={skip}>{t('tour.skip')}<Icon name="next" size={12} /></button>
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={stop} aria-label={t('tour.stop')}><Icon name="x" size={12} /></button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
