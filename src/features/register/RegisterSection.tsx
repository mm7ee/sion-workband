import { useVirtualizer } from '@tanstack/react-virtual';
import { AnimatePresence, motion } from 'framer-motion';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CONTRACTORS, contractorById, fullName, workerCompliance, type Compliance } from '@/data/generate';
import { useApp, useScopedWorkers } from '@/store/useApp';
import { access } from '@/lib/permissions';
import { Section } from '@/components/Section';
import { Avatar } from '@/components/Avatar';
import { StatusChip } from '@/components/StatusChip';

type StatusFilter = 'all' | Compliance | 'blocked';
const ROW = 62;

export function RegisterSection() {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const bands = useApp((s) => s.bands);
  const presence = useApp((s) => s.presence);
  const select = useApp((s) => s.selectWorker);
  const workers = useScopedWorkers();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const [contractor, setContractor] = useState<string>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const parent = useRef<HTMLDivElement>(null);
  const edit = access(role, 'editWorkers');

  const rows = useMemo(() => {
    const needle = dq.trim().toLowerCase();
    return workers
      .map((w) => ({ w, c: workerCompliance(w), blocked: bands[w.bandId]?.state === 'blocked' }))
      .filter(({ w, c, blocked }) => {
        if (contractor !== 'all' && w.contractorId !== contractor) return false;
        if (status === 'blocked' && !blocked) return false;
        if (status !== 'all' && status !== 'blocked' && c !== status) return false;
        if (!needle) return true;
        return `${fullName(w)} ${w.bandId} ${contractorById(w.contractorId).name} ${w.trade} ${w.id}`.toLowerCase().includes(needle);
      });
  }, [workers, bands, dq, contractor, status]);

  const v = useVirtualizer({ count: rows.length, getScrollElement: () => parent.current, estimateSize: () => ROW, overscan: 8 });
  const contractors = CONTRACTORS.filter((c) => workers.some((w) => w.contractorId === c.id));
  const statuses: StatusFilter[] = ['all', 'ok', 'soon', 'expired', 'blocked'];
  const statusLabel = (s: StatusFilter) => (s === 'all' ? t('register.all') : s === 'ok' ? t('register.compliant') : s === 'soon' ? t('register.expiring') : s === 'expired' ? t('register.expired') : t('register.blocked'));

  return (
    <Section id="register" eyebrow={t('register.eyebrow')} title={t('register.title')}>
      <div className="glass p-4">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">{t('register.search')}</span>
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" /></svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('register.search')} className="w-full rounded-full bg-veil/[0.04] py-2.5 pl-10 pr-4 text-sm outline-none ring-1 ring-veil/10 placeholder:text-ink-faint focus:ring-accent" />
          </label>
          <div className="seg" role="radiogroup" aria-label={t('register.employer')}>
            {[{ id: 'all', short: t('register.all'), color: '' }, ...contractors].map((c) => (
              <button key={c.id} role="radio" aria-checked={contractor === c.id} onClick={() => setContractor(c.id)} className={`relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${contractor === c.id ? 'text-onaccent' : 'text-ink-muted hover:text-ink'}`}>
                {contractor === c.id && <motion.span layoutId="reg-c" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                {c.color && <span className="relative h-2 w-2 rounded-full" style={{ background: c.color }} />}
                <span className="relative">{c.short}</span>
              </button>
            ))}
          </div>
          <div className="seg" role="radiogroup" aria-label={t('register.status')}>
            {statuses.map((s) => (
              <button key={s} role="radio" aria-checked={status === s} onClick={() => setStatus(s)} className={`relative rounded-full px-3 py-1.5 text-xs ${status === s ? 'text-onaccent' : 'text-ink-muted hover:text-ink'}`}>
                {status === s && <motion.span layoutId="reg-s" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                <span className="relative">{statusLabel(s)}</span>
              </button>
            ))}
          </div>
        </div>

        <div role="table" aria-label={t('register.eyebrow')} aria-rowcount={rows.length + 1}>
        <div role="rowgroup">
          <div className="hidden grid-cols-[2.2fr_1.6fr_1.3fr_0.9fr_1.1fr_auto] gap-4 border-b border-veil/5 px-3 pb-2 text-[11px] uppercase tracking-wider text-ink-faint md:grid" role="row">
            <span role="columnheader">{t('register.name')}</span><span role="columnheader">{t('register.employer')}</span><span role="columnheader">{t('register.band')}</span><span role="columnheader">{t('register.location')}</span><span role="columnheader">{t('register.status')}</span><span role="columnheader" className="w-20"><span className="sr-only">{t('register.edit')}</span></span>
          </div>
        </div>
        <div ref={parent} className="scroll-thin h-[520px] overflow-y-auto" role="rowgroup" data-lenis-prevent>
          <div style={{ height: v.getTotalSize(), position: 'relative' }}>
            {v.getVirtualItems().map((vi) => {
              const { w, c, blocked } = rows[vi.index];
              const loc = presence[w.id] ?? 'off';
              return (
                <div
                  key={w.id}
                  role="row"
                  aria-rowindex={vi.index + 2}
                  tabIndex={0}
                  onClick={() => select(w.id)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), select(w.id))}
                  className="absolute inset-x-0 grid cursor-pointer grid-cols-[1fr_auto] items-center gap-4 rounded-xl px-3 transition-colors hover:bg-veil/[0.04] focus-visible:bg-veil/[0.06] md:grid-cols-[2.2fr_1.6fr_1.3fr_0.9fr_1.1fr_auto]"
                  style={{ top: vi.start, height: ROW }}
                >
                  <span className="flex min-w-0 items-center gap-3" role="cell">
                    <Avatar worker={w} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{fullName(w)}</span>
                      <span className="block truncate text-xs text-ink-faint">{w.trade}</span>
                    </span>
                  </span>
                  <span className="hidden items-center gap-2 truncate text-sm text-ink-muted md:flex" role="cell">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: contractorById(w.contractorId).color }} />
                    <span className="truncate">{contractorById(w.contractorId).name}</span>
                  </span>
                  <span className="hidden font-mono text-xs text-ink-muted md:block" role="cell">{w.bandId}</span>
                  <span className="hidden font-mono text-xs md:block" role="cell">
                    {loc === 'off' ? <span className="text-ink-faint">—</span> : <span className={loc === 'surface' ? 'text-teal' : 'text-orange'}>{t(`dash.levelShort.${loc}`)}</span>}
                  </span>
                  <span className="flex flex-wrap gap-1" role="cell">
                    {blocked ? <StatusChip status="blocked" /> : <StatusChip status={c} />}
                  </span>
                  <span className="hidden w-20 justify-end md:flex" role="cell">
                    <AnimatePresence>
                      {edit !== 'no' && (
                        <motion.span initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }} exit={{ opacity: 0, width: 0 }} className="overflow-hidden whitespace-nowrap text-xs text-ink-faint">
                          {edit === 'limited' ? t('register.editLimited') : t('register.edit')} →
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </div>
              );
            })}
          </div>
          {rows.length === 0 && <p className="py-16 text-center text-sm text-ink-faint">{t('register.noResults')}</p>}
        </div>
        </div>
        <p className="mt-3 flex justify-between text-xs text-ink-faint">
          <span>{t('register.count', { count: rows.length })}</span>
          {edit === 'no' && <span>{t('register.readOnly')}</span>}
        </p>
      </div>
    </Section>
  );
}
