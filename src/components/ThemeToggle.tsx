import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { toggleTheme, useTheme } from '@/lib/theme';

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
