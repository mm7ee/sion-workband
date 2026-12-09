import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/icons/Icon';
import { ThemeToggle } from '@/components/ThemeToggle';
import { RoleMenu } from '@/features/roles/RoleMenu';
import { navigate, useNav } from '@/lib/nav';
import { useApp } from '@/store/useApp';
import { Clock, MiniHeadcount, SiteSwitcher } from './HeaderWidgets';
import { groupOf } from './navItems';

export function Header({ onMenu }: { onMenu: () => void }) {
  const { t } = useTranslation();
  const view = useNav((s) => s.view);
  const setPalette = useApp((s) => s.setPalette);
  const title = view === 'home' ? t('shell.home') : view === 'settings' ? t('shell.settings') : t(`shell.pages.${view}`);
  const group = view === 'home' || view === 'settings' ? null : t(`shell.groups.${groupOf(view)}`);

  return (
    <header className="sticky top-0 z-[60] border-b border-veil/10 bg-navy-950/80 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenu} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink-muted hairline hover:text-ink lg:hidden" aria-label={t('shell.menu')}>
          <Icon name="sidebar" size={17} />
        </button>

        <nav aria-label={t('shell.breadcrumb')} className="min-w-0 flex-1">
          <ol className="flex items-center gap-2 text-sm">
            <li className="hidden sm:block">
              <button type="button" onClick={() => navigate('home')} className="text-ink-faint transition-colors hover:text-ink">{t('shell.workspace')}</button>
            </li>
            {group && (
              <>
                <li className="hidden text-ink-faint/60 xl:block" aria-hidden="true">/</li>
                <li className="hidden whitespace-nowrap text-ink-faint xl:block">{group}</li>
              </>
            )}
            <li className="hidden text-ink-faint/60 sm:block" aria-hidden="true">/</li>
            <li className="min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={view} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.14 }} className="block truncate font-medium text-ink" aria-current="page">
                  {title}
                </motion.span>
              </AnimatePresence>
            </li>
          </ol>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => setPalette(true)} className="hidden h-9 w-52 items-center gap-2 rounded-xl bg-veil/[0.04] px-3 text-left text-[13px] text-ink-faint hairline transition-colors hover:text-ink lg:flex xl:w-64">
            <Icon name="search" size={14} />
            <span className="flex-1 truncate">{t('shell.search')}</span>
            <kbd className="rounded bg-veil/10 px-1.5 font-mono text-[10px]">⌘K</kbd>
          </button>
          <button type="button" onClick={() => setPalette(true)} className="grid h-9 w-9 place-items-center rounded-full text-ink-muted hairline hover:text-ink lg:hidden" aria-label={t('shell.search')}>
            <Icon name="search" size={15} />
          </button>
          <MiniHeadcount />
          <Clock />
          <SiteSwitcher />
          <ThemeToggle />
          <span className="mx-0.5 hidden h-6 w-px bg-veil/10 sm:block" />
          <RoleMenu />
        </div>
      </div>
    </header>
  );
}
