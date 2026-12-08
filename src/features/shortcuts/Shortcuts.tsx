import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/store/useApp';
import { toggleLanguage, toggleOffline } from '@/lib/actions';
import { canSee } from '@/lib/permissions';
import { useTour } from '@/features/tour/tourStore';
import { toggleTheme } from '@/lib/theme';

const KEYS: [string, string][] = [['T', 'T'], ['O', 'O'], ['L', 'L'], ['G', 'G'], ['D', 'D'], ['⌘K', 'K'], ['?', 'Q']];

export function Shortcuts() {
  const { t } = useTranslation();
  const open = useApp((s) => s.shortcutsOpen);
  const role = useApp((s) => s.role);
  const setOpen = useApp((s) => s.setShortcuts);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const s = useApp.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        s.setPalette(!s.paletteOpen);
        return;
      }
      if (e.key === 'Escape') {
        s.setPalette(false);
        s.setShortcuts(false);
        s.setPermissions(false);
        return;
      }
      const el = e.target instanceof Element ? e.target : null;
      if (e.metaKey || e.ctrlKey || e.altKey || el?.closest('input, textarea, select, [contenteditable=true]') || s.paletteOpen) return;
      switch (e.key) {
        case 't': case 'T': if (!canSee(s.role, 'gate')) return; s.requestTap(); break;
        case 'o': case 'O': if (!canSee(s.role, 'offline')) return; toggleOffline(); break;
        case 'l': case 'L': toggleLanguage(); break;
        case 'd': case 'D': toggleTheme(); break;
        case 'g': case 'G': { const tour = useTour.getState(); if (tour.running) tour.stop(); else tour.start(); break; }
        case '?': s.setShortcuts(!s.shortcutsOpen); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[95] grid place-items-center bg-navy-950/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="keys-title" className="glass-strong w-full max-w-sm p-6" initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <h3 id="keys-title" className="mb-4 font-display text-lg font-semibold">{t('keys.title')}</h3>
            <ul className="space-y-2">
              {KEYS.filter(([, id]) => (id !== 'T' || canSee(role, 'gate')) && (id !== 'O' || canSee(role, 'offline'))).map(([k, id], i) => (
                <motion.li key={id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">{t(`keys.${id}`)}</span>
                  <kbd className="min-w-[2.2rem] rounded-md bg-veil/10 px-2 py-1 text-center font-mono text-xs shadow-[inset_0_-2px_0_rgb(0_0_0/0.3)]">{k}</kbd>
                </motion.li>
              ))}
            </ul>
            <button className="btn-ghost mt-5 w-full" onClick={() => setOpen(false)} autoFocus>{t('keys.close')}</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
