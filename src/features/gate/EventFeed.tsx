import { Icon } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { shortName, workerById } from '@/data/generate';
import { useApp } from '@/store/useApp';
import { fmtTime } from '@/lib/format';

const dot = { granted: 'bg-green', warning: 'bg-amber', denied: 'bg-red' } as const;

export function EventFeed({ limit = 9 }: { limit?: number }) {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const events = useApp((s) => s.events);
  const queue = useApp((s) => s.queue);
  const siteId = useApp((s) => s.siteId);
  const items = useMemo(() => {
    const q = [...queue].reverse().map((e) => ({ e, queued: true }));
    const ev = events.filter((e) => e.siteId === siteId).map((e) => ({ e, queued: false }));
    return [...q, ...ev].slice(0, limit);
  }, [events, queue, siteId, limit]);

  return (
    <div className="glass flex min-h-0 flex-1 flex-col p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-green pulse-dot" />
          {t('gate.feed')}
        </h3>
        <span className="font-mono text-[11px] text-ink-faint">{items.length}</span>
      </div>
      <ul tabIndex={0} aria-label={t('gate.feed')} className="scroll-thin -mr-2 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overflow-x-hidden pr-2">
        <AnimatePresence initial={false}>
          {items.map(({ e, queued }) => {
            const w = workerById(e.workerId);
            return (
              <motion.li
                key={`${e.id}-${queued ? 'q' : 's'}-${e.retry ? 'r' : ''}`}
                layout
                initial={{ opacity: 0, y: -16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 30 }}
                transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                className={`rounded-xl px-3 py-2 hairline ${queued ? 'bg-orange/[0.07]' : 'bg-veil/[0.025]'}`}
              >
                <div className="flex items-center gap-2 text-[13px]">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${dot[e.result]}`} />
                  <span className="truncate font-medium">{w ? shortName(w) : e.workerId}</span>
                  <span className={`rounded px-1 font-mono text-[10px] ${e.direction === 'in' ? 'bg-teal/15 text-teal' : 'bg-veil/10 text-ink-muted'}`}>{e.direction === 'in' ? t('gate.eventIn') : t('gate.eventOut')}</span>
                  {queued && <span className="ml-auto shrink-0 font-mono text-[10px] text-orange"><Icon name="lock" size={10} className="-mt-0.5 mr-1 align-middle" />{t('gate.queued')}</span>}
                  {!queued && <span className="ml-auto shrink-0 font-mono text-[11px] text-ink-faint">{fmtTime(e.ts, lang)}</span>}
                </div>
                <div className="mt-1 flex gap-3 truncate font-mono text-[10.5px] text-ink-faint">
                  <span title="Event ID (ULID)">{e.id}</span>
                  <span className="text-ink-muted">{e.deviceId}</span>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {items.length === 0 && <li className="py-6 text-center text-sm text-ink-faint">{t('gate.feedEmpty')}</li>}
      </ul>
    </div>
  );
}
