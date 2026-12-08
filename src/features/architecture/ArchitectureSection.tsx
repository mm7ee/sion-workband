import { Icon, type IconName } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Section } from '@/components/Section';
import { Logo } from '@/components/Logo';
import { useReducedMotion } from '@/lib/hooks';

type NodeId = 'band' | 'gates' | 'mobile' | 'cache' | 'queue' | 'offlineMode' | 'api' | 'core' | 'dash' | 'notify' | 'db' | 's3' | 'ops';
const N: Record<NodeId, { x: number; y: number; w: number; color: string; icon: IconName }> = {
  band: { x: 50, y: 95, w: 190, color: '#14A89B', icon: 'band' },
  gates: { x: 50, y: 225, w: 190, color: '#14A89B', icon: 'gate' },
  mobile: { x: 50, y: 355, w: 190, color: '#14A89B', icon: 'phone' },
  cache: { x: 365, y: 95, w: 200, color: '#F28C28', icon: 'layers' },
  queue: { x: 365, y: 225, w: 200, color: '#F28C28', icon: 'inbox' },
  offlineMode: { x: 365, y: 355, w: 200, color: '#F28C28', icon: 'wifiOff' },
  api: { x: 700, y: 75, w: 260, color: '#2F7FED', icon: 'shield' },
  core: { x: 700, y: 160, w: 260, color: '#2F7FED', icon: 'cog' },
  dash: { x: 700, y: 245, w: 125, color: '#7B61FF', icon: 'grid' },
  notify: { x: 835, y: 245, w: 125, color: '#7B61FF', icon: 'mail' },
  db: { x: 700, y: 330, w: 125, color: '#2BB673', icon: 'database' },
  s3: { x: 835, y: 330, w: 125, color: '#2BB673', icon: 'cloud' },
  ops: { x: 700, y: 415, w: 260, color: '#8494AD', icon: 'sync' },
};
const H = 56;
const mid = (id: NodeId, side: 'l' | 'r' | 't' | 'b') => {
  const n = N[id];
  if (side === 'l') return [n.x, n.y + H / 2];
  if (side === 'r') return [n.x + n.w, n.y + H / 2];
  if (side === 't') return [n.x + n.w / 2, n.y];
  return [n.x + n.w / 2, n.y + H];
};
const curve = (a: number[], b: number[]) => `M ${a[0]} ${a[1]} C ${(a[0] + b[0]) / 2} ${a[1]}, ${(a[0] + b[0]) / 2} ${b[1]}, ${b[0]} ${b[1]}`;
const vline = (a: number[], b: number[]) => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;
const LINKS: { d: string; color: string; dur: number }[] = [
  { d: vline(mid('band', 'b'), mid('gates', 't')), color: '#14A89B', dur: 1.6 },
  { d: curve(mid('gates', 'r'), mid('cache', 'l')), color: '#14A89B', dur: 2 },
  { d: curve(mid('gates', 'r'), mid('queue', 'l')), color: '#F28C28', dur: 1.8 },
  { d: curve(mid('mobile', 'r'), mid('queue', 'l')), color: '#F28C28', dur: 2.2 },
  { d: curve(mid('queue', 'r'), mid('api', 'l')), color: '#F28C28', dur: 2.4 },
  { d: curve(mid('api', 'l'), mid('cache', 'r')), color: '#2F7FED', dur: 2.6 },
  { d: vline(mid('api', 'b'), mid('core', 't')), color: '#2F7FED', dur: 1.2 },
  { d: curve([760, 216], mid('dash', 't')), color: '#7B61FF', dur: 1.4 },
  { d: curve([900, 216], mid('notify', 't')), color: '#7B61FF', dur: 1.4 },
  { d: vline(mid('dash', 'b'), mid('db', 't')), color: '#2BB673', dur: 1.3 },
  { d: vline(mid('notify', 'b'), mid('s3', 't')), color: '#2BB673', dur: 1.3 },
];

export function ArchitectureSection() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<NodeId>('queue');
  const info = t(`arch.nodes.${hover}`, { returnObjects: true }) as string[];
  const milestones = t('arch.m', { returnObjects: true }) as string[][];

  return (
    <Section id="architecture" eyebrow={t('arch.eyebrow')} title={t('arch.title')} sub={t('arch.sub')}>
      <div className="glass overflow-hidden p-4 sm:p-6" data-tour="arch">
        <div className="[perspective:1600px]">
          <motion.div initial={{ rotateX: 18, opacity: 0, y: 30 }} whileInView={{ rotateX: 8, opacity: 1, y: 0 }} viewport={{ once: true, margin: '-15%' }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} style={{ transformStyle: 'preserve-3d' }}>
            <svg viewBox="0 0 1000 500" className="w-full" role="group" aria-label={`${t('arch.field')} → ${t('arch.edge')} → ${t('arch.cloud')}`}>
              <defs>
                <filter id="pglow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>
              {/* layer planes */}
              {[
                { x: 30, w: 230, label: t('arch.field'), c: '#14A89B' },
                { x: 345, w: 240, label: t('arch.edge'), c: '#F28C28' },
                { x: 680, w: 300, label: t('arch.cloud'), c: '#2F7FED' },
              ].map((l) => (
                <g key={l.x}>
                  <rect x={l.x} y={30} width={l.w} height={460} rx={18} fill={`${l.c}0d`} stroke={`${l.c}55`} strokeDasharray={l.x === 680 ? undefined : '4 6'} />
                  <text x={l.x + 16} y={56} fill={l.c} fontSize="12" fontFamily="JetBrains Mono Variable" letterSpacing="1.5">{l.label.toUpperCase()}</text>
                </g>
              ))}
              <text x={964} y={480} textAnchor="end" style={{ fill: 'rgb(var(--ink-faint))' }} fontSize="11" fontFamily="JetBrains Mono Variable">af-south-1</text>
              {/* links + packets */}
              {LINKS.map((l, i) => (
                <g key={i}>
                  <path d={l.d} fill="none" stroke={l.color} strokeOpacity="0.35" strokeWidth="1.5" />
                  {!reduced && [0, 0.5].map((off) => (
                    <circle key={off} r="3.5" fill={l.color} filter="url(#pglow)">
                      <animateMotion dur={`${l.dur}s`} begin={`${off * l.dur + i * 0.13}s`} repeatCount="indefinite" path={l.d} />
                    </circle>
                  ))}
                </g>
              ))}
              {/* nodes */}
              {(Object.keys(N) as NodeId[]).map((id) => {
                const n = N[id];
                const title = (t(`arch.nodes.${id}`, { returnObjects: true }) as string[])[0];
                const on = hover === id;
                return (
                  <g key={id} transform={`translate(${n.x} ${n.y})`} tabIndex={0} role="button" aria-label={title} onMouseEnter={() => setHover(id)} onFocus={() => setHover(id)} style={{ cursor: 'pointer', outline: 'none' }}>
                    <rect width={n.w} height={H} rx={12} stroke={n.color} strokeWidth={on ? 2 : 1} style={{ transition: 'all .2s', fill: on ? `${n.color}33` : 'rgb(var(--navy-900))' }} />
                    <g transform={`translate(14 ${H / 2 - 9})`} style={{ color: n.color }}><Icon name={n.icon} size={18} strokeWidth={1.2} /></g>
                    <text x={40} y={H / 2 + 5} fontSize={n.w < 150 ? 11.5 : 13} fontWeight="600" style={{ fill: 'rgb(var(--ink))' }} fontFamily="Inter Variable">
                      {title.length > (n.w < 150 ? 13 : 30) ? `${title.slice(0, n.w < 150 ? 12 : 29)}…` : title}
                    </text>
                  </g>
                );
              })}
            </svg>
          </motion.div>
        </div>
        <div className="mt-2 flex min-h-[56px] items-center gap-3 rounded-xl bg-veil/[0.03] px-4 py-3 hairline" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.p key={hover} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="text-sm">
              <span className="font-semibold" style={{ color: N[hover].color }}>{info[0]}</span>
              <span className="text-ink-muted"> — {info[1]}</span>
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* ownership */}
      <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="relative mt-20 overflow-hidden rounded-[28px] p-10 text-center sm:p-16" style={{ background: 'radial-gradient(800px 300px at 50% 0%, rgb(20 168 155 / 0.25), transparent 70%), linear-gradient(180deg, rgb(var(--navy-800) / 0.8), rgb(var(--navy-950) / 0.6))', boxShadow: 'inset 0 0 0 1px rgb(var(--veil) / 0.08)' }}>
        <div className="mx-auto mb-6 w-fit"><Logo size={64} pulse /></div>
        <p className="font-display text-4xl font-semibold tracking-tight sm:text-6xl">{t('arch.ownership')}</p>
        <p className="mx-auto mt-4 max-w-2xl text-ink-muted">{t('arch.ownershipSub')}</p>
        <p className="mt-6 font-display text-lg text-teal">{t('arch.closing')}</p>
      </motion.div>

      {/* milestones */}
      <div className="mt-16">
        <p className="eyebrow mb-4">{t('arch.milestones')}</p>
        <ol className="relative grid gap-3 md:grid-cols-5">
          <div className="absolute left-0 right-0 top-[22px] hidden h-px bg-gradient-to-r from-teal via-blue to-orange md:block" aria-hidden="true" />
          {milestones.map(([code, title, when], i) => (
            <motion.li key={code} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="relative">
              <span className={`relative z-10 grid h-11 w-11 place-items-center rounded-full font-mono text-xs font-semibold ${i === 4 ? 'bg-orange text-onaccent shadow-[0_0_24px_rgb(242_140_40/0.6)]' : 'bg-navy-800 text-teal ring-1 ring-teal/50'}`}>{code}</span>
              <p className="mt-3 text-sm font-semibold">{title}</p>
              <p className="font-mono text-xs text-ink-faint">{when}</p>
            </motion.li>
          ))}
        </ol>
      </div>

    </Section>
  );
}
