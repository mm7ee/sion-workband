import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@/components/icons/Icon';
import { Logo } from '@/components/Logo';
import { canSee } from '@/lib/permissions';
import { navigate, useNav, type View } from '@/lib/nav';
import { useApp } from '@/store/useApp';
import { useTour } from '@/features/tour/tourStore';
import { NAV_GROUPS } from './navItems';

const spring = { type: 'spring', stiffness: 520, damping: 40 } as const;

function NavButton({ view, icon, label, badge, collapsed, variant, onDone }: { view: View; icon: IconName; label: string; badge?: number; collapsed: boolean; variant: string; onDone?: () => void }) {
  const active = useNav((s) => s.view) === view;
  return (
    <button
      type="button"
      data-nav={view}
      onClick={() => {
        navigate(view);
        onDone?.();
      }}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? label : undefined}
      className={`group relative flex w-full items-center gap-3 rounded-xl py-2 text-sm transition-colors ${collapsed ? 'justify-center px-0' : 'px-3'} ${active ? 'font-medium text-ink' : 'text-ink-muted hover:bg-veil/[0.05] hover:text-ink'}`}
    >
      {active && <motion.span layoutId={`nav-pill-${variant}`} className="absolute inset-0 rounded-xl bg-accent/[0.13] shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.28)]" transition={spring} />}
      {active && !collapsed && <motion.span layoutId={`nav-bar-${variant}`} className="absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" transition={spring} />}
      <Icon name={icon} size={17} className={`relative shrink-0 ${active ? 'text-accent' : ''}`} />
      {!collapsed && <span className="relative flex-1 truncate text-left">{label}</span>}
      {!!badge && (
        <span className={`relative grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orange px-1 font-mono text-[10px] font-bold text-onaccent ${collapsed ? '!absolute right-1.5 top-0.5' : ''}`}>
          {badge > 99 ? '99+' : badge}
          <span className="sr-only"> new</span>
        </span>
      )}
    </button>
  );
}

function SidebarBody({ collapsed, variant, onToggle, onDone }: { collapsed: boolean; variant: string; onToggle?: () => void; onDone?: () => void }) {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const alerts = useApp((s) => s.alerts.length);
  const queued = useApp((s) => s.queue.length);
  const startTour = useTour((s) => s.start);
  const badges: Partial<Record<View, number>> = { alerts, offline: queued };

  return (
    <div className="flex h-full flex-col">
      <button type="button" onClick={() => { navigate('home'); onDone?.(); }} className={`flex h-16 shrink-0 items-center gap-3 ${collapsed ? 'justify-center' : 'px-5'}`} aria-label="Sion WorkBand — Overview">
        <span className="text-orange"><Logo size={30} /></span>
        {!collapsed && (
          <span className="min-w-0 text-left leading-tight">
            <span className="block font-display text-[15px] font-semibold text-ink">Sion WorkBand</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-amber">{t('shell.brandSub')}</span>
          </span>
        )}
      </button>

      <nav className="scroll-thin flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4" aria-label={t('shell.navLabel')} data-lenis-prevent>
        <div className="pt-2">
          <NavButton view="home" icon="grid" label={t('shell.home')} collapsed={collapsed} variant={variant} onDone={onDone} />
        </div>
        {NAV_GROUPS.map(({ g, items }) => {
          const visible = items.filter((i) => canSee(role, i.id));
          if (!visible.length) return null;
          return (
            <div key={g} className="mt-5">
              {collapsed ? <div className="mx-2 mb-2 border-t border-veil/10" /> : <p className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-faint">{t(`shell.groups.${g}`)}</p>}
              <ul className="space-y-0.5">
                {visible.map((i) => (
                  <li key={i.id}>
                    <NavButton view={i.id} icon={i.icon} label={t(`shell.pages.${i.id}`)} badge={badges[i.id]} collapsed={collapsed} variant={variant} onDone={onDone} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="space-y-0.5 border-t border-veil/10 p-3">
        <button type="button" onClick={() => { onDone?.(); startTour(); }} title={collapsed ? t('shell.tour') : undefined} className={`flex w-full items-center gap-3 rounded-xl py-2 text-sm text-ink-muted transition-colors hover:bg-veil/[0.05] hover:text-ink ${collapsed ? 'justify-center' : 'px-3'}`}>
          <span className="grid h-[17px] w-[17px] shrink-0 place-items-center rounded-full bg-orange text-onaccent"><Icon name="play" size={8} strokeWidth={2} className="ml-px" /></span>
          {!collapsed && <span className="flex-1 text-left">{t('shell.tour')}</span>}
          {!collapsed && <kbd className="rounded bg-veil/10 px-1.5 font-mono text-[10px] text-ink-faint">G</kbd>}
        </button>
        <NavButton view="settings" icon="cog" label={t('shell.settings')} collapsed={collapsed} variant={variant} onDone={onDone} />
        {onToggle && (
          <button type="button" onClick={onToggle} aria-label={collapsed ? t('shell.expand') : t('shell.collapse')} aria-expanded={!collapsed} title={collapsed ? t('shell.expand') : undefined} className={`flex w-full items-center gap-3 rounded-xl py-2 text-sm text-ink-faint transition-colors hover:bg-veil/[0.05] hover:text-ink ${collapsed ? 'justify-center' : 'px-3'}`}>
            <Icon name="sidebar" size={17} className="shrink-0" />
            {!collapsed && <span className="flex-1 text-left">{t('shell.collapse')}</span>}
          </button>
        )}
      </div>
    </div>
  );
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }: { collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onCloseMobile: () => void }) {
  const { t } = useTranslation();
  useEffect(() => {
    if (!mobileOpen) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCloseMobile();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      <aside
        className="fixed inset-y-0 left-0 z-[70] hidden border-r border-veil/10 bg-navy-900/80 backdrop-blur-xl transition-[width] duration-300 ease-snap lg:block"
        style={{ width: collapsed ? 76 : 256 }}
        aria-label={t('shell.navLabel')}
      >
        <SidebarBody collapsed={collapsed} variant="desk" onToggle={onToggle} />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[80] lg:hidden">
            <motion.div className="absolute inset-0 bg-navy-950/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCloseMobile} />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={t('shell.navLabel')}
              className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-veil/10 bg-navy-900 shadow-2xl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            >
              <button type="button" onClick={onCloseMobile} className="absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-full text-ink-muted hairline hover:text-ink" aria-label={t('shell.closeMenu')}>
                <Icon name="x" size={14} />
              </button>
              <SidebarBody collapsed={false} variant="mobile" onDone={onCloseMobile} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
