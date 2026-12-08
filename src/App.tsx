import { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { TopBar } from '@/components/TopBar';
import { Loader } from '@/components/Loader';
import { Contours } from '@/components/Contours';
import { Toasts } from '@/components/Toasts';
import { LinkStatus } from '@/components/LinkStatus';
import { Hero } from '@/features/hero/Hero';
import { GateSection } from '@/features/gate/GateSection';
import { OfflineSection } from '@/features/offline/OfflineSection';
import { DashboardSection } from '@/features/dashboard/DashboardSection';
import { RegisterSection } from '@/features/register/RegisterSection';
import { ProfileDrawer } from '@/features/register/ProfileDrawer';
import { LifecycleSection } from '@/features/lifecycle/LifecycleSection';
import { AlertsSection } from '@/features/alerts/AlertsSection';
import { MobileSection } from '@/features/mobile/MobileSection';
import { ArchitectureSection } from '@/features/architecture/ArchitectureSection';
import { Tour } from '@/features/tour/Tour';
import { CommandPalette } from '@/features/palette/CommandPalette';
import { Shortcuts } from '@/features/shortcuts/Shortcuts';
import { PermissionsPanel } from '@/features/roles/PermissionsPanel';
import { useReducedMotion } from '@/lib/hooks';
import { setLenis } from '@/lib/scroll';
import { useApp } from '@/store/useApp';
import { LazyMount, mountAll } from '@/components/LazyMount';
import { useTranslation } from 'react-i18next';
import { LoginPage } from '@/features/auth/LoginPage';
import { Footer } from '@/components/Footer';
import { canSee } from '@/lib/permissions';
import { restoreSession, useSession } from '@/lib/session';

gsap.registerPlugin(ScrollTrigger);
restoreSession();

export function App() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setLoading(false), []);
  const ambientTick = useApp((s) => s.ambientTick);
  const signedIn = useSession((s) => s.role) !== null;
  const role = useApp((s) => s.role);
  const show = (id: string) => canSee(role, id);

  // smooth scroll, wired into GSAP's ticker so ScrollTrigger stays in sync
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    setLenis(lenis);
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, [reduced]);

  // first real interaction mounts the rest of the story so shortcuts and the tour always have a target
  useEffect(() => {
    if (!signedIn) return;
    const on = () => mountAll();
    window.addEventListener('keydown', on, { once: true, capture: true });
    window.addEventListener('pointerdown', on, { once: true, capture: true });
    return () => {
      window.removeEventListener('keydown', on, { capture: true });
      window.removeEventListener('pointerdown', on, { capture: true });
    };
  }, [signedIn]);

  // the site breathes: presence shifts and ambient taps every few seconds
  useEffect(() => {
    const id = window.setInterval(ambientTick, 3500);
    return () => window.clearInterval(id);
  }, [ambientTick]);

  return (
    <MotionConfig reducedMotion="user">
      {loading && <Loader onDone={done} reduced={reduced} />}
      <div className="bg-terrain" aria-hidden="true" />
      <Contours />
      <AnimatePresence mode="wait">
        {!signedIn ? (
          <LoginPage key="login" ready={!loading} />
        ) : (
          <motion.div key="app" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
            <a href="#gate" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-onaccent">{t('app.skip')}</a>
            <TopBar />
            <main className="relative">
              <Hero ready={!loading} />
              {show('gate') && <LazyMount id="gate" minHeight={1150}><GateSection /></LazyMount>}
              {show('offline') && <LazyMount id="offline" minHeight={900}><OfflineSection /></LazyMount>}
              {show('dashboard') && <LazyMount id="dashboard" minHeight={1500}><DashboardSection /></LazyMount>}
              {show('register') && <LazyMount id="register" minHeight={950}><RegisterSection /></LazyMount>}
              {show('lifecycle') && <LazyMount id="lifecycle" minHeight={1000}><LifecycleSection /></LazyMount>}
              {show('alerts') && <LazyMount id="alerts" minHeight={1050}><AlertsSection /></LazyMount>}
              {show('mobile') && <LazyMount id="mobile" minHeight={1000}><MobileSection /></LazyMount>}
              {show('architecture') && <LazyMount id="architecture" minHeight={1900}><ArchitectureSection /></LazyMount>}
            </main>
            <Footer />
            <ProfileDrawer />
            <LinkStatus />
            <Toasts />
            <Tour />
            <CommandPalette />
            <Shortcuts />
            <PermissionsPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
