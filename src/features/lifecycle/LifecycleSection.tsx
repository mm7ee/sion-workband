import { Icon } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fullName, siteById, workerById } from '@/data/generate';
import type { AuditEntry, BandAction, BandState, ReasonCode } from '@/data/types';
import { useApp } from '@/store/useApp';
import { ACTIONS, allowed } from '@/lib/bandMachine';
import { CONTRACTOR_SELF, access } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import { sfx } from '@/lib/audio';
import { useReducedMotion } from '@/lib/hooks';
import { Section } from '@/components/Section';

const NODE: Record<BandState, { x: number; y: number; color: string }> = {
  stock: { x: 90, y: 180, color: '#7086A8' },
  active: { x: 330, y: 180, color: '#14A89B' },
  blocked: { x: 590, y: 90, color: '#E5484D' },
  retired: { x: 590, y: 280, color: '#8494AD' },
};
const EDGES: Record<string, { d: string; label: BandAction; lx: number; ly: number }> = {
  issue: { d: 'M 140 180 L 278 180', label: 'issue', lx: 209, ly: 168 },
  block: { d: 'M 375 160 Q 470 70 540 82', label: 'block', lx: 450, ly: 92 },
  unblock: { d: 'M 548 112 Q 470 170 382 178', label: 'unblock', lx: 480, ly: 168 },
  retireA: { d: 'M 372 205 Q 470 280 540 280', label: 'retire', lx: 450, ly: 270 },
  retireB: { d: 'M 590 125 L 590 245', label: 'retire', lx: 612, ly: 188 },
  replace: { d: 'M 610 58 C 560 -20 140 -20 92 130', label: 'replace', lx: 350, ly: 22 },
};
const REASONS: Record<BandAction, ReasonCode[]> = {
  issue: ['new', 'found'],
  block: ['lost', 'damaged', 'disciplinary'],
  unblock: ['found', 'new'],
  replace: ['lost', 'damaged', 'expired'],
  retire: ['endOfContract', 'damaged', 'expired', 'disciplinary'],
};

function edgeFor(action: BandAction, from: BandState): string[] {
  if (action === 'issue') return ['issue'];
  if (action === 'block') return ['block'];
  if (action === 'unblock') return ['unblock'];
  if (action === 'retire') return [from === 'blocked' ? 'retireB' : 'retireA'];
  return from === 'active' ? ['block', 'replace', 'issue'] : ['replace', 'issue'];
}

/** token that travels along the given SVG paths in sequence */
function Token({ paths, color, onDone, reduced }: { paths: string[]; color: string; onDone: () => void; reduced: boolean }) {
  const ref = useRef<SVGCircleElement>(null);
  const measure = useRef<SVGPathElement>(null);
  useEffect(() => {
    let raf = 0;
    let idx = 0;
    let start = performance.now();
    const dur = reduced ? 60 : 520;
    const step = (now: number) => {
      const p = measure.current;
      const c = ref.current;
      if (!p || !c) return;
      p.setAttribute('d', EDGES[paths[idx]].d);
      const k = Math.min(1, (now - start) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const pt = p.getPointAtLength(e * p.getTotalLength());
      c.setAttribute('cx', String(pt.x));
      c.setAttribute('cy', String(pt.y));
      if (k >= 1) {
        idx++;
        start = now;
        if (idx >= paths.length) return onDone();
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [paths, onDone, reduced]);
  return (
    <g>
      <path ref={measure} fill="none" stroke="none" />
      <circle ref={ref} r="8" fill={color} style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
    </g>
  );
}

function TypeLine({ text, animate }: { text: string; animate: boolean }) {
  const [n, setN] = useState(animate ? 0 : text.length);
  useEffect(() => {
    if (!animate) return setN(text.length);
    setN(0);
    const id = window.setInterval(() => setN((x) => (x >= text.length ? (window.clearInterval(id), x) : x + 2)), 16);
    return () => window.clearInterval(id);
  }, [text, animate]);
  return <span className={n < text.length ? 'caret' : ''}>{text.slice(0, n)}</span>;
}

export function LifecycleSection() {
  const { t } = useTranslation();
  const lang = useApp((s) => s.lang);
  const role = useApp((s) => s.role);
  const siteId = useApp((s) => s.siteId);
  const bands = useApp((s) => s.bands);
  const audit = useApp((s) => s.audit);
  const selectedId = useApp((s) => s.selectedBandId);
  const selectBand = useApp((s) => s.selectBand);
  const bandAction = useApp((s) => s.bandAction);
  const toast = useApp((s) => s.toast);
  const reduced = useReducedMotion();
  const [q, setQ] = useState('');
  const [modal, setModal] = useState<BandAction | null>(null);
  const [reason, setReason] = useState<ReasonCode>('lost');
  const [token, setToken] = useState<{ paths: string[]; color: string; key: number; run: () => void } | null>(null);
  const [replaced, setReplaced] = useState<{ old: string; fresh: string } | null>(null);
  const [lastAuditId, setLastAuditId] = useState<string | null>(null);
  const perm = access(role, 'bands');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const order: Record<BandState, number> = { blocked: 0, active: 1, stock: 2, retired: 3 };
    return Object.values(bands)
      .filter((b) => b.siteId === siteId)
      .filter((b) => role !== 'contractor' || (b.workerId !== null && workerById(b.workerId)?.contractorId === CONTRACTOR_SELF))
      .filter((b) => {
        if (!needle) return true;
        const w = b.workerId ? workerById(b.workerId) : undefined;
        return `${b.id} ${w ? fullName(w) : ''}`.toLowerCase().includes(needle);
      })
      .sort((a, b) => order[a.state] - order[b.state] || a.id.localeCompare(b.id))
      .slice(0, 60);
  }, [bands, siteId, q, role]);

  const band = selectedId ? bands[selectedId] : undefined;
  const worker = band?.workerId ? workerById(band.workerId) : undefined;
  const actions = band ? allowed(band.state) : [];

  const confirm = () => {
    if (!band || !modal) return;
    const action = modal;
    setModal(null);
    if (perm === 'request') {
      bandAction(band.id, action, reason);
      toast(t('life.requested'), 'info');
      return;
    }
    const from = band.state;
    const color = action === 'block' || action === 'replace' ? '#E5484D' : action === 'retire' ? '#8494AD' : '#14A89B';
    setToken({
      paths: edgeFor(action, from),
      color,
      key: Date.now(),
      run: () => {
        const res = bandAction(band.id, action, reason);
        if (action === 'replace' && res.newBandId) setReplaced({ old: band.id, fresh: res.newBandId });
        else setReplaced(null);
        if (action === 'block' || action === 'replace') sfx.buzz();
        else sfx.chime();
        setToken(null);
      },
    });
  };

  useEffect(() => {
    if (audit[0] && audit[0].id !== lastAuditId) setLastAuditId(audit[0].id);
  }, [audit, lastAuditId]);

  const siteAudit = audit.filter((a) => a.siteId === siteId).slice(0, 8);
  const line = (a: AuditEntry) =>
    t('life.auditLine', {
      who: a.who,
      action: a.action === 'request' ? t('life.actions.request') : t(`life.actions.${a.action}`),
      band: a.bandId,
      reason: t(`life.reasons.${a.reason}`),
      site: siteById(a.siteId).name,
    }) + (a.newBandId ? ` → ${t('life.replaced', { band: a.newBandId })}` : '');

  return (
    <Section id="lifecycle" eyebrow={t('life.eyebrow')} title={t('life.title')} sub={t('life.sub')}>
      <div className="grid gap-4 lg:grid-cols-12">
        {/* band picker */}
        <div className="glass flex flex-col p-4 lg:col-span-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('life.search')} aria-label={t('life.search')} className="mb-3 w-full rounded-full bg-veil/[0.04] px-4 py-2 text-sm outline-none ring-1 ring-veil/10 placeholder:text-ink-faint focus:ring-accent" />
          <ul className="scroll-thin -mr-2 max-h-[420px] flex-1 space-y-1 overflow-y-auto pr-2" data-lenis-prevent role="listbox" aria-label={t('life.selectBand')}>
            {list.map((b) => {
              const w = b.workerId ? workerById(b.workerId) : undefined;
              return (
                <li key={b.id} role="none">
                  <button role="option" aria-selected={b.id === selectedId} onClick={() => { selectBand(b.id); setReplaced(null); }} className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${b.id === selectedId ? 'bg-accent/15 ring-1 ring-accent/40' : 'hover:bg-veil/5'}`}>
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: NODE[b.state].color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-xs">{b.id}</span>
                      <span className="block truncate text-[11px] text-ink-faint">{w ? fullName(w) : t('life.unassigned')}</span>
                    </span>
                    <span className="text-[10px] text-ink-faint">{t(`life.states.${b.state}`)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* state machine */}
        <div className="glass relative p-4 lg:col-span-6" data-tour="lifecycle">
          <svg viewBox="-10 -20 720 360" className="w-full" role="img" aria-label={t('life.eyebrow')}>
            <defs>
              <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" style={{ fill: 'rgb(var(--ink-faint))' }} /></marker>
            </defs>
            {Object.entries(EDGES).map(([k, e]) => {
              const live = band && actions.includes(e.label) && (k !== 'retireA' || band.state === 'active') && (k !== 'retireB' || band.state === 'blocked');
              return (
                <g key={k}>
                  <path d={e.d} fill="none" strokeWidth={live ? 2 : 1.5} strokeDasharray={k === 'replace' ? '6 6' : undefined} markerEnd="url(#arr)" style={{ stroke: live ? 'rgb(var(--ink))' : 'rgb(var(--veil) / 0.22)', transition: 'stroke .25s' }} />
                  {k !== 'retireB' && (
                    <text x={e.lx} y={e.ly} textAnchor="middle" fontSize="12" style={{ fill: live ? 'rgb(var(--ink))' : 'rgb(var(--ink-faint))' }} fontFamily="Inter Variable">{t(`life.actions.${e.label}`)}</text>
                  )}
                </g>
              );
            })}
            {(Object.keys(NODE) as BandState[]).map((s) => {
              const n = NODE[s];
              const cur = band?.state === s;
              return (
                <g key={s} transform={`translate(${n.x} ${n.y})`}>
                  {cur && !reduced && (
                    <circle r="44" fill="none" stroke={n.color} strokeWidth="1.5">
                      <animate attributeName="r" from="44" to="70" dur="1.8s" repeatCount="indefinite" />
                      <animate attributeName="opacity" from="0.8" to="0" dur="1.8s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <motion.circle r="44" style={{ fill: cur ? `${n.color}33` : 'rgb(var(--veil) / 0.03)' }} stroke={n.color} strokeWidth={cur ? 2.5 : 1.2} animate={{ scale: cur ? 1.06 : 1 }} transition={{ type: 'spring', stiffness: 400, damping: 20 }} />
                  <text y="5" textAnchor="middle" fontSize="14" fontWeight="600" style={{ fill: 'rgb(var(--ink))' }} fontFamily="Space Grotesk Variable">{t(`life.states.${s}`)}</text>
                </g>
              );
            })}
            {token && <Token key={token.key} paths={token.paths} color={token.color} onDone={token.run} reduced={reduced} />}
          </svg>

          {/* selected band + actions */}
          <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-veil/5 pt-4">
            {band ? (
              <>
                <div className="mr-auto min-w-0">
                  <p className="font-mono text-sm">{band.id}</p>
                  <p className="truncate text-xs text-ink-faint">{worker ? `${fullName(worker)} · ${worker.id}` : t('life.unassigned')}</p>
                </div>
                <div className="flex flex-wrap gap-2" data-tour="band-actions">
                  <AnimatePresence initial={false} mode="popLayout">
                    {perm === 'no' ? (
                      <motion.span key="no" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs inline-flex items-center gap-1.5 text-xs text-ink-faint"><Icon name="lock" size={13} />{t('life.noAccess')}</motion.span>
                    ) : (
                      ACTIONS.filter((a) => actions.includes(a)).map((a) => (
                        <motion.button
                          layout
                          key={`${a}-${perm}`}
                          initial={{ opacity: 0, scale: 0.8, width: 0 }}
                          animate={{ opacity: 1, scale: 1, width: 'auto' }}
                          exit={{ opacity: 0, scale: 0.8, width: 0 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                          disabled={!!token}
                          onClick={() => { setReason(REASONS[a][0]); setModal(a); }}
                          className={`${a === 'block' || a === 'replace' ? 'btn-danger' : a === 'retire' ? 'btn-ghost' : 'btn-primary'} overflow-hidden whitespace-nowrap px-3 py-1.5 text-xs`}
                          data-action={a}
                        >
                          {perm === 'request' ? t('life.requestAction', { action: t(`life.actions.${a}`) }) : t(`life.actions.${a}`)}
                        </motion.button>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <p className="text-sm text-ink-faint">{t('life.selectBand')}</p>
            )}
          </div>

          {/* replace: old band locks red, new band materialises */}
          <AnimatePresence>
            {replaced && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden">
                <motion.div initial={{ borderColor: 'rgb(20 168 155)' }} animate={{ borderColor: 'rgb(229 72 77)' }} transition={{ duration: 0.4 }} className="rounded-xl border-2 bg-red/10 p-3">
                  <p className="font-mono text-xs line-through decoration-red">{replaced.old}</p>
                  <p className="text-xs text-red"><Icon name="lock" size={11} className="-mt-0.5 mr-1 align-middle" />{t('life.states.blocked')}</p>
                </motion.div>
                <span className="text-ink-faint">→</span>
                <motion.div initial={{ opacity: 0, scale: 0.6, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ delay: 0.3, duration: 0.5 }} className="rounded-xl border-2 border-teal bg-teal/10 p-3 shadow-[0_0_30px_rgb(20_168_155/0.35)]">
                  <p className="font-mono text-xs">{replaced.fresh}</p>
                  <p className="text-xs text-teal"><Icon name="check" size={11} className="-mt-0.5 mr-1 align-middle" />{t('life.sameWorker')}{worker ? ` · ${fullName(worker)}` : ''}</p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* audit */}
        <div className="glass p-4 lg:col-span-3">
          <h3 className="mb-3 text-sm font-semibold">{t('life.audit')}</h3>
          <ol className="space-y-2.5" aria-live="polite">
            <AnimatePresence initial={false}>
              {siteAudit.map((a) => (
                <motion.li key={a.id} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-veil/[0.03] p-2.5 hairline">
                  <p className="font-mono text-[10.5px] text-ink-faint">{fmtDateTime(a.ts, lang)} · {t(`roles.${a.role}`)}</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-ink-muted"><TypeLine text={line(a)} animate={a.id === lastAuditId && Date.now() - a.ts < 4000 && !reduced} /></p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        </div>
      </div>

      {/* reason modal */}
      <AnimatePresence>
        {modal && band && (
          <motion.div className="fixed inset-0 z-[85] grid place-items-center bg-navy-950/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setModal(null)}>
            <motion.div role="dialog" aria-modal="true" aria-labelledby="reason-title" initial={{ y: 16, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ type: 'spring', stiffness: 450, damping: 34 }} className="glass-strong w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && setModal(null)}>
              <h3 id="reason-title" className="font-display text-lg font-semibold">{t('life.reasonTitle', { action: perm === 'request' ? t('life.requestAction', { action: t(`life.actions.${modal}`) }) : t(`life.actions.${modal}`), band: band.id })}</h3>
              <fieldset className="mt-4">
                <legend className="mb-2 text-xs text-ink-faint">{t('life.reasonPrompt')}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {REASONS[modal].map((r, i) => (
                    <label key={r} className={`cursor-pointer rounded-xl px-3 py-2.5 text-sm ring-1 transition-colors ${reason === r ? 'bg-accent/15 ring-accent' : 'ring-veil/10 hover:bg-veil/5'}`}>
                      <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="sr-only" autoFocus={i === 0} />
                      {t(`life.reasons.${r}`)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-6 flex justify-end gap-2">
                <button className="btn-ghost" onClick={() => setModal(null)}>{t('life.cancel')}</button>
                <button className={modal === 'block' || modal === 'replace' ? 'btn-danger' : 'btn-primary'} onClick={confirm} data-confirm>{t('life.confirm')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Section>
  );
}
