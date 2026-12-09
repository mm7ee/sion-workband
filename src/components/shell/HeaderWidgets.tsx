import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SITES, siteById } from '@/data/generate';
import type { SiteId } from '@/data/types';
import { useApp, useHeadcount } from '@/store/useApp';
import { useNow } from '@/lib/hooks';
import { fmtTime } from '@/lib/format';
import { CountUp } from '@/components/CountUp';
import { Flag } from '@/components/Flag';


export function Clock() {
  const now = useNow(1000);
  const lang = useApp((s) => s.lang);
  const { t } = useTranslation();
  return (
    <span className="hidden items-center gap-1.5 font-mono text-xs text-ink-muted 2xl:flex" title="Africa/Johannesburg">
      <span className="h-1.5 w-1.5 rounded-full bg-teal pulse-dot" />
      {fmtTime(now, lang)} <span className="text-ink-faint">{t('app.now')}</span>
    </span>
  );
}

export function SiteSwitcher() {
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
            className="glass-strong absolute right-0 top-11 z-50 w-72 p-1.5"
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

export function MiniHeadcount() {
  const { t } = useTranslation();
  const hc = useHeadcount();
  return (
    <div className="hidden items-center gap-3 rounded-full px-3 py-1.5 text-xs hairline whitespace-nowrap 2xl:flex" aria-live="off">
      <span className="text-ink-faint">{t('app.onSite')}</span>
      <CountUp value={hc.onSite} className="font-mono font-semibold text-ink" duration={0.5} />
      <span className="h-3 w-px bg-veil/10" />
      <span className="text-ink-faint">{t('app.underground')}</span>
      <CountUp value={hc.underground} className="font-mono font-semibold text-orange" duration={0.5} />
    </div>
  );
}

