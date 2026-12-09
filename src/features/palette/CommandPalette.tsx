import { toggleTheme } from '@/lib/theme';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { contractorById, fullName } from '@/data/generate';
import { useApp } from '@/store/useApp';
import { scrollToSection } from '@/lib/nav';
import { toggleLanguage, toggleOffline } from '@/lib/actions';
import { canSee, SECTION_ORDER } from '@/lib/permissions';
import { useTour } from '@/features/tour/tourStore';
import { Avatar } from '@/components/Avatar';
import type { Worker } from '@/data/types';

interface Item { id: string; group: string; label: string; hint?: string; worker?: Worker; run: () => void }

export function CommandPalette() {
  const { t } = useTranslation();
  const open = useApp((s) => s.paletteOpen);
  const setOpen = useApp((s) => s.setPalette);
  const workers = useApp((s) => s.workers);
  const bands = useApp((s) => s.bands);
  const role = useApp((s) => s.role);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      window.setTimeout(() => input.current?.focus(), 30);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const needle = q.trim().toLowerCase();
    const close = () => setOpen(false);
    const pageLabel = (id: string) => (id === 'hero' ? t('shell.home') : id === 'settings' ? t('shell.settings') : t(`shell.pages.${id}`));
    const sections: Item[] = (['hero', ...SECTION_ORDER, 'settings'] as string[]).filter((id) => canSee(role, id)).map((id) => ({ id: `s-${id}`, group: t('palette.sections'), label: pageLabel(id), hint: id === 'hero' ? '/' : `/${id}`, run: () => { close(); scrollToSection(id); } }));
    const actions: Item[] = [
      { id: 'a-tap', group: t('palette.actions'), label: t('palette.tap'), hint: 'T', run: () => { close(); scrollToSection('gate'); useApp.getState().requestTap(); } },
      { id: 'a-off', group: t('palette.actions'), label: t('palette.toggleOffline'), hint: 'O', run: () => { close(); toggleOffline(); } },
      { id: 'a-lang', group: t('palette.actions'), label: t('palette.switchLang'), hint: 'L', run: () => { close(); toggleLanguage(); } },
      { id: 'a-theme', group: t('palette.actions'), label: t('keys.D'), hint: 'D', run: () => { close(); toggleTheme(); } },
      { id: 'a-tour', group: t('palette.actions'), label: t('tour.play'), hint: 'G', run: () => { close(); useTour.getState().start(); } },
    ];
    const allowed = actions.filter((a) => (a.id !== 'a-tap' || canSee(role, 'gate')) && (a.id !== 'a-off' || canSee(role, 'offline')));
    const match = (s: string) => !needle || s.toLowerCase().includes(needle);
    const out = [...sections.filter((i) => match(i.label)), ...allowed.filter((i) => match(i.label))];
    if (needle.length >= 2) {
      out.push(...workers.filter((w) => match(`${fullName(w)} ${w.id}`)).slice(0, 6).map((w) => ({
        id: `w-${w.id}`, group: t('palette.workers'), label: fullName(w), hint: contractorById(w.contractorId).short, worker: w,
        run: () => { close(); useApp.getState().selectWorker(w.id); },
      })));
      out.push(...Object.values(bands).filter((b) => canSee(role, 'lifecycle') && match(b.id)).slice(0, 5).map((b) => ({
        id: `b-${b.id}`, group: t('palette.bands'), label: b.id, hint: t(`life.states.${b.state}`),
        run: () => { close(); useApp.getState().setSite(b.siteId); useApp.getState().selectBand(b.id); scrollToSection('lifecycle'); },
      })));
    }
    return out;
  }, [q, workers, bands, t, setOpen, role]);

  useEffect(() => setActive(0), [q]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === 'Enter') { e.preventDefault(); items[active]?.run(); }
  };

  let lastGroup = '';
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[96] flex items-start justify-center bg-navy-950/70 p-4 pt-[14vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div role="dialog" aria-modal="true" aria-label={t('app.commandHint')} className="glass-strong w-full max-w-xl overflow-hidden" initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 36 }} onClick={(e) => e.stopPropagation()}>
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder={t('palette.placeholder')} className="w-full border-b border-veil/10 bg-transparent px-5 py-4 text-base outline-none placeholder:text-ink-faint" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={items[active]?.id} />
            <ul id="palette-list" role="listbox" className="scroll-thin max-h-[50vh] overflow-y-auto p-2" data-lenis-prevent>
              {items.map((it, i) => {
                const header = it.group !== lastGroup ? it.group : null;
                lastGroup = it.group;
                return (
                  <li key={it.id} role="none">
                    {header && <p role="presentation" className="px-3 pb-1 pt-3 text-[10px] uppercase tracking-wider text-ink-faint">{header}</p>}
                    <button id={it.id} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={it.run} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === active ? 'bg-accent/15 text-ink' : 'text-ink-muted'}`}>
                      {it.worker && <Avatar worker={it.worker} size={24} />}
                      <span className="flex-1 truncate">{it.label}</span>
                      {it.hint && <span className="font-mono text-[11px] text-ink-faint">{it.hint}</span>}
                    </button>
                  </li>
                );
              })}
              {items.length === 0 && <li role="none" className="px-3 py-6 text-center text-sm text-ink-faint">{t('palette.none')}</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
