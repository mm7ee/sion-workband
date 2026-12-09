import { Icon } from '@/components/icons/Icon';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useTranslation } from 'react-i18next';
import { useAfterPaint, useInView, useIsMobile, useReducedMotion } from '@/lib/hooks';
import { scrollToSection } from '@/lib/scroll';
import { visibleSections } from '@/lib/permissions';
import { useApp } from '@/store/useApp';
import { Logo } from '@/components/Logo';
import { Ripple } from '@/components/Ripple';
import { useTour } from '@/features/tour/tourStore';

const HeroScene = lazy(() => import('@/scenes/HeroScene'));

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } },
};

export function Hero({ ready }: { ready: boolean }) {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const progress = useRef(0);
  const section = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [viewRef, inView] = useInView<HTMLDivElement>('0px');
  const startTour = useTour((s) => s.start);
  // paint the headline and buttons first; the 3D scene starts once the browser is idle
  const painted = useAfterPaint();

  useEffect(() => {
    if (reduced || !section.current || !copy.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section.current,
        start: 'top top',
        end: '+=90%',
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          progress.current = self.progress;
        },
      });
      gsap.to(copy.current, {
        opacity: 0,
        y: -60,
        ease: 'none',
        scrollTrigger: { trigger: section.current, start: 'top top', end: '+=45%', scrub: true },
      });
    });
    return () => ctx.revert();
  }, [reduced]);

  const kpis = [t('hero.kpiPilot'), t('hero.kpiMilestones'), t('hero.kpiSupport'), t('hero.kpiLang')];

  return (
    <section id="hero" ref={section} className="relative z-10 h-[100svh] min-h-[640px] w-full overflow-hidden" aria-labelledby="hero-title">
      <div ref={viewRef} className="absolute inset-0">
        <Suspense
          fallback={
            <div className="absolute inset-0 grid place-items-center md:pl-[40%]">
              <div className="relative grid h-56 w-56 place-items-center text-orange">
                <Ripple color="#F28C28" />
                <Logo size={160} />
              </div>
            </div>
          }
        >
          {ready && painted && <HeroScene progress={progress} active={inView} reduced={reduced} mobile={mobile} />}
        </Suspense>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950/80 via-navy-950/30 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-navy-950 to-transparent" />
      <div ref={copy} className="relative mx-auto flex h-full max-w-[1400px] items-end px-4 pb-24 sm:px-6 md:items-center md:pb-0 lg:px-10">
        <motion.div variants={stagger} initial="hidden" animate={ready ? 'show' : 'hidden'} className="max-w-2xl pt-16">
          <motion.p variants={item} className="eyebrow mb-5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-orange pulse-dot" />
            {t('hero.eyebrow')}
          </motion.p>
          <motion.h1 variants={item} id="hero-title" className="font-display text-[2.6rem] font-semibold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
            {t('hero.title1')}
            <span className="mt-1 block bg-gradient-to-r from-teal via-[rgb(var(--hero-mid))] to-orange bg-clip-text text-transparent">{t('hero.title2')}</span>
          </motion.h1>
          <motion.p variants={item} className="mt-6 max-w-xl text-base text-ink-muted sm:text-lg">{t('hero.sub')}</motion.p>
          <motion.div variants={item} className="pointer-events-auto mt-8 flex flex-wrap gap-3">
            <button className="btn-primary px-6 py-3 text-[15px]" onClick={() => scrollToSection(visibleSections(role)[0] ?? 'dashboard')}>
              {t('hero.launch')}
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
            </button>
            <button className="btn-ghost px-6 py-3 text-[15px]" onClick={startTour}>
              <span className="grid h-5 w-5 place-items-center rounded-full bg-orange text-onaccent"><Icon name="play" size={9} strokeWidth={2} className="ml-px" /></span>
              {t('hero.tour')}
            </button>
          </motion.div>
          <motion.ul variants={item} className="mt-10 flex flex-wrap gap-2" aria-label="Proposal highlights">
            {kpis.map((k) => (
              <li key={k} className="glass !rounded-full px-3.5 py-1.5 font-mono text-xs text-ink-muted">{k}</li>
            ))}
          </motion.ul>
        </motion.div>
      </div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ delay: 0.8 }} className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-ink-faint md:flex">
        <span className="font-mono uppercase tracking-[0.2em]">{t('hero.scroll')}</span>
        <span className="relative h-9 w-5 rounded-full border border-veil/20">
          <motion.span className="absolute left-1/2 top-1.5 h-2 w-1 -translate-x-1/2 rounded-full bg-orange" animate={reduced ? {} : { y: [0, 12, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} />
        </span>
      </motion.div>
    </section>
  );
}
