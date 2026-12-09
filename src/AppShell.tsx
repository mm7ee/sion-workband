import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Toasts } from '@/components/Toasts';
import { LinkStatus } from '@/components/LinkStatus';
import { Footer } from '@/components/Footer';
import { Sidebar } from '@/components/shell/Sidebar';
import { Header } from '@/components/shell/Header';
import { Overview } from '@/features/home/Overview';
import { SettingsPage } from '@/features/settings/SettingsPage';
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
import { canSee, type SectionId } from '@/lib/permissions';
import { navigate, useNav } from '@/lib/nav';
import { useApp } from '@/store/useApp';

const PAGES: Record<SectionId, ComponentType> = {
  gate: GateSection,
  offline: OfflineSection,
  dashboard: DashboardSection,
  register: RegisterSection,
  lifecycle: LifecycleSection,
  alerts: AlertsSection,
  mobile: MobileSection,
  architecture: ArchitectureSection,
};

const SIDEBAR_KEY = 'sion-sidebar';
const readCollapsed = (): boolean => {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * Everything behind sign-in: a sidebar + header workspace that shows one page at a time.
 * Split into its own chunk so the login page loads fast; the login page warms it in idle time (lib/preload.ts).
 */
export default function AppShell({ ready }: { ready: boolean }) {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const view = useNav((s) => s.view);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  const allowed = view === 'home' || view === 'settings' || canSee(role, view);
  const shown = allowed ? view : 'home';

  // a role that cannot open this page (deep link, account switch) lands on the Overview
  useEffect(() => {
    if (!allowed) navigate('home', { replace: true });
  }, [allowed]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
    } catch {
      /* private mode */
    }
  }, [collapsed]);

  // page title + move focus to the new page for keyboard and screen-reader users
  useEffect(() => {
    const name = shown === 'home' ? t('shell.home') : shown === 'settings' ? t('shell.settings') : t(`shell.pages.${shown}`);
    document.title = `${name} · Sion WorkBand`;
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
  }, [shown, t]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const Page = shown === 'home' || shown === 'settings' ? null : PAGES[shown];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-onaccent">{t('app.skip')}</a>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} mobileOpen={mobileOpen} onCloseMobile={closeMobile} />
      <div className={`flex min-h-[100svh] flex-col transition-[padding] duration-300 ease-snap ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <Header onMenu={() => setMobileOpen(true)} />
        <main id="main" ref={main} tabIndex={-1} className="relative flex-1 outline-none" aria-label={t('shell.mainLabel')}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={shown} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
              {shown === 'home' ? <Overview ready={ready} /> : shown === 'settings' ? <SettingsPage /> : Page && (
                <>
                  <h1 className="sr-only">{t(`shell.pages.${shown}`)}</h1>
                  <Page />
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
      </div>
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
