import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Loader } from '@/components/Loader';
import { Contours } from '@/components/Contours';
import { useReducedMotion } from '@/lib/hooks';
import { setLenis } from '@/lib/scroll';
import { useApp } from '@/store/useApp';
import { LoginPage } from '@/features/auth/LoginPage';
import { restoreSession, useSession } from '@/lib/session';
import { loadShell, warmApp } from '@/lib/preload';

gsap.registerPlugin(ScrollTrigger);
restoreSession();

const AppShell = lazy(loadShell);

/** The intro animation plays once per device; returning visitors go straight in. */
const SEEN = 'sion-seen';
const seenBefore = (): boolean => {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
};

export function App() {
  const reduced = useReducedMotion();
  const [loading, setLoading] = useState(() => !seenBefore());
  const done = useCallback(() => {
    setLoading(false);
    try {
      localStorage.setItem(SEEN, '1');
    } catch {
      /* ignore */
    }
  }, []);
  const ambientTick = useApp((s) => s.ambientTick);
  const signedIn = useSession((s) => s.role) !== null;

  // React is up: drop the static boot splash from index.html (the intro Loader also does this when it plays),
  // then start fetching the signed-in app + 3D engine as soon as the browser is idle
  useEffect(() => {
    document.getElementById('boot')?.remove();
    warmApp();
  }, []);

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
          <Suspense key="app" fallback={null}>
            <AppShell ready={!loading} />
          </Suspense>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
