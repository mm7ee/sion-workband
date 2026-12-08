import { toggleTheme, useTheme } from '@/lib/theme';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SITES, siteById } from '@/data/generate';
import type { SiteId } from '@/data/types';
import { useApp, useHeadcount } from '@/store/useApp';
import { useNow } from '@/lib/hooks';
import { fmtTime } from '@/lib/format';
import { setLanguage } from '@/lib/actions';
import { canSee } from '@/lib/permissions';
import { scrollToSection } from '@/lib/scroll';
import { RoleMenu } from '@/features/roles/RoleMenu';
import { Wordmark } from './Logo';
import { CountUp } from './CountUp';
import { Flag } from './Flag';

export const NAV = ['gate', 'offline', 'dashboard', 'register', 'lifecycle', 'alerts', 'mobile', 'architecture'] as const;

function Clock() {
  const now = useNow(1000);
  const lang = useApp((s) => s.lang);
  const { t } = useTranslation();
  return (
    <span className="hidden items-center gap-1.5 font-mono text-xs text-ink-muted lg:flex" title="Africa/Johannesburg">
      <span className="h-1.5 w-1.5 rounded-full bg-teal pulse-dot" />
      {fmtTime(now, lang)} <span className="text-ink-faint">{t('app.now')}</span>
    </span>
  );
}

function SiteSwitcher() {
  const siteId = useApp((s) => s.siteId);
  const setSite = useApp((s) => s.setSite);
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const site = siteById(siteId);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm hover:bg-veil/5 hairline" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}>
        <span className="sr-only">{t('app.site')}: </span>
        <Flag site={site.id} />
        <span className="hidden max-w-[150px] truncate whitespace-nowrap font-medium md:inline">{site.name}</span>
        <span className="hidden rounded-full bg-teal/15 px-1.5 py-0.5 font-mono text-[10px] text-teal sm:inline">{site.protection}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="glass-strong absolute left-0 top-11 z-50 w-72 p-1.5"
          >
            {SITES.map((s) => (
              <li key={s.id} role="none">
                <button
                  role="option"
                  aria-selected={s.id === siteId}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-veil/5 ${s.id === siteId ? 'bg-veil/[0.06]' : ''}`}
                  onClick={() => {
                    setSite(s.id as SiteId);
                    setOpen(false);
                  }}
                >
                  <Flag site={s.id} size={22} />
                  <span className="flex-1">
                    <span className="block font-medium">{s.name}</span>
                    <span className="block text-xs text-ink-faint">{s.place}, {s.country}</span>
                  </span>
                  <span className="rounded-full bg-teal/15 px-1.5 py-0.5 font-mono text-[10px] text-teal">{s.protection}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function MiniHeadcount() {
  const { t } = useTranslation();
  const hc = useHeadcount();
  return (
    <div className="hidden items-center gap-3 rounded-full px-3 py-1.5 text-xs hairline 2xl:flex" aria-live="off">
      <span className="text-ink-faint">{t('app.onSite')}</span>
      <CountUp value={hc.onSite} className="font-mono font-semibold text-ink" duration={0.5} />
      <span className="h-3 w-px bg-veil/10" />
      <span className="text-ink-faint">{t('app.underground')}</span>
      <CountUp value={hc.underground} className="font-mono font-semibold text-orange" duration={0.5} />
    </div>
  );
}

export function ThemeToggle() {
  const { t } = useTranslation();
  const theme = useTheme((s) => s.theme);
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={dark}
      aria-label={dark ? t('app.themeLight') : t('app.themeDark')}
      title={`${dark ? t('app.themeLight') : t('app.themeDark')} (D)`}
      className="relative flex h-8 w-[3.6rem] shrink-0 items-center rounded-full p-1 hairline"
      style={{ background: 'rgb(var(--veil) / 0.06)' }}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 34 }}
        className={`grid h-6 w-6 place-items-center rounded-full shadow ${dark ? 'ml-auto bg-navy-700 text-amber' : 'bg-white text-orange'}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.svg key={theme} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" initial={{ rotate: -90, scale: 0.5, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 90, scale: 0.5, opacity: 0 }} transition={{ duration: 0.2 }}>
            {dark ? <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" fill="currentColor" /> : <><circle cx="12" cy="12" r="4.5" fill="currentColor" /><path d="M12 1.5v2.5M12 20v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M1.5 12H4M20 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8" /></>}
          </motion.svg>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}

export function TopBar() {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const lang = useApp((s) => s.lang);
  const muted = useApp((s) => s.muted);
  const setMuted = useApp((s) => s.setMuted);
  const setPalette = useApp((s) => s.setPalette);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-[60] transition-colors duration-300 ${scrolled ? 'bg-navy-950/75 backdrop-blur-xl' : ''}`}>
      <div className={`absolute inset-x-0 bottom-0 h-px bg-veil/10 transition-opacity ${scrolled ? 'opacity-100' : 'opacity-0'}`} />
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <a href="#hero" onClick={(e) => { e.preventDefault(); scrollToSection('hero'); }} className="shrink-0" aria-label="Sion WorkBand">
          <Wordmark />
        </a>
        <span className="hidden whitespace-nowrap rounded-full border border-dashed border-amber/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber lg:inline">{t('app.demoBadge')}</span>
        <nav className="ml-2 hidden items-center gap-0.5 min-[1700px]:flex" aria-label="Sections">
          {NAV.filter((id) => canSee(role, id)).map((id) => (
            <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); scrollToSection(id); }} className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] text-ink-muted transition-colors hover:bg-veil/5 hover:text-ink">
              {t(`nav.${id}`)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <MiniHeadcount />
          <Clock />
          <button onClick={() => setPalette(true)} className="hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs text-ink-faint hairline hover:text-ink md:flex">
            <span className="sr-only">{t('app.commandHint')}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" /></svg>
            <kbd className="font-mono">⌘K</kbd>
          </button>
          <SiteSwitcher />
          <div className="seg !flex-nowrap !p-0.5" role="group" aria-label={t('app.language')}>
            {(['en', 'fr'] as const).map((l) => (
              <button key={l} onClick={() => setLanguage(l)} aria-pressed={lang === l} className={`relative rounded-full px-2.5 py-1 text-xs font-semibold uppercase ${lang === l ? 'text-onaccent' : 'text-ink-muted hover:text-ink'}`}>
                {lang === l && <motion.span layoutId="lang-pill" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                <span className="relative">{l}</span>
              </button>
            ))}
          </div>
          <ThemeToggle />
          <button onClick={() => setMuted(!muted)} className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hairline hover:text-ink" aria-label={muted ? t('app.unmute') : t('app.mute')} aria-pressed={!muted}>
            {muted ? (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="m17 9 5 6m0-6-5 6" stroke="currentColor" strokeWidth="2" /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            )}
          </button>
          <RoleMenu />
        </div>
      </div>
    </header>
  );
}
