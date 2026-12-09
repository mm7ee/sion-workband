import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { TopBar } from '@/components/TopBar';
import { Toasts } from '@/components/Toasts';
import { LinkStatus } from '@/components/LinkStatus';
import { Footer } from '@/components/Footer';
import { LazyMount, mountAll } from '@/components/LazyMount';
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
import { canSee } from '@/lib/permissions';
import { useApp } from '@/store/useApp';

/**
 * Everything behind sign-in. Split into its own chunk so the login page loads fast;
 * the login page warms this module in idle time (see lib/preload.ts), so sign-in is instant.
 */
export default function AppShell({ ready }: { ready: boolean }) {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const show = (id: string) => canSee(role, id);

  // first real interaction mounts the rest of the story so shortcuts and the tour always have a target
  useEffect(() => {
    const on = () => mountAll();
    window.addEventListener('keydown', on, { once: true, capture: true });
    window.addEventListener('pointerdown', on, { once: true, capture: true });
    return () => {
      window.removeEventListener('keydown', on, { capture: true });
      window.removeEventListener('pointerdown', on, { capture: true });
    };
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <a href="#gate" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-onaccent">{t('app.skip')}</a>
      <TopBar />
      <main className="relative">
        <Hero ready={ready} />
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
  );
}
