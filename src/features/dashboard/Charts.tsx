import type { TFunction } from 'i18next';
import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import type { MixSlice, TrendPoint } from './data';

export type ChartMode = 'light' | 'dark';

/** Palette steps per surface. Light steps are re-validated for ≥3:1 against #FFF. */
export const STATUS_C = {
  dark: { ok: '#2BB673', soon: '#F2C94C', expired: '#E5484D' },
  light: { ok: '#1F9A60', soon: '#D49A12', expired: '#D93D42' },
} as const;
export const DOC_C = {
  dark: { induction: '#3D8BF2', medical: '#C2932F', licence: '#2BB673' },
  light: { induction: '#2F7FE0', medical: '#A8771A', licence: '#1F9A60' },
} as const;
export const SERIES_C = {
  dark: { onSite: '#F28C28', underground: '#3D8BF2' },
  light: { onSite: '#E8711A', underground: '#2F7FE0' },
} as const;

const theme = (m: ChartMode) =>
  m === 'light'
    ? { surface: '#FFFFFF', grid: 'rgb(24 28 38 / 0.08)', cursor: 'rgb(24 28 38 / 0.25)' }
    : { surface: '#0F223F', grid: 'rgb(var(--veil) / 0.07)', cursor: 'rgb(var(--veil) / 0.3)' };
const axis = { tickLine: false, axisLine: false } as const;

function Tip({ active, payload, label, unit }: TooltipProps<number, string> & { unit?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="cx-tip px-3 py-2 text-xs">
      {label !== undefined && <div className="mb-1 font-semibold">{label}</div>}
      {payload.map((p) => (
        <div key={String(p.dataKey) + p.name} className="flex items-center gap-2 text-ink-muted">
          <span className="h-2 w-2 rounded-sm" style={{ background: (p.payload as { color?: string }).color ?? p.color }} />
          {p.name}: <span className="font-mono font-semibold text-ink">{p.value}{unit}</span>
        </div>
      ))}
    </div>
  );
}

export function TrendChart({ data, t, anim, mode }: { data: TrendPoint[]; t: TFunction; anim: boolean; mode: ChartMode }) {
  const th = theme(mode);
  const c = SERIES_C[mode];
  const step = Math.max(1, Math.round(data.length / 7));
  return (
    <ResponsiveContainer>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id={`tr-on-${mode}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c.onSite} stopOpacity={0.32} /><stop offset="1" stopColor={c.onSite} stopOpacity={0.02} /></linearGradient>
          <linearGradient id={`tr-ug-${mode}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c.underground} stopOpacity={0.28} /><stop offset="1" stopColor={c.underground} stopOpacity={0.02} /></linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={th.grid} strokeDasharray="4 4" />
        <XAxis dataKey="label" {...axis} interval={step - 1} tickMargin={8} minTickGap={10} />
        <YAxis {...axis} width={40} allowDecimals={false} />
        <Tooltip content={<Tip />} cursor={{ stroke: th.cursor, strokeDasharray: '3 3' }} />
        <Area type="monotone" dataKey="onSite" name={t('console.onSite')} stroke={c.onSite} strokeWidth={2.25} fill={`url(#tr-on-${mode})`} isAnimationActive={anim} animationDuration={900} activeDot={{ r: 5, stroke: th.surface, strokeWidth: 2 }} dot={false} />
        <Area type="monotone" dataKey="underground" name={t('console.underground')} stroke={c.underground} strokeWidth={2.25} fill={`url(#tr-ug-${mode})`} isAnimationActive={anim} animationDuration={900} animationBegin={150} activeDot={{ r: 5, stroke: th.surface, strokeWidth: 2 }} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

interface SectorShape { cx: number; cy: number; innerRadius: number; outerRadius: number; startAngle: number; endAngle: number; fill: string }
function ActiveSlice(p: unknown) {
  const s = p as SectorShape;
  return <Sector cx={s.cx} cy={s.cy} innerRadius={s.innerRadius - 2} outerRadius={s.outerRadius + 7} startAngle={s.startAngle} endAngle={s.endAngle} fill={s.fill} cornerRadius={4} />;
}

export function MixDonut({ data, mode, selected, onSelect, total, totalLabel, anim }: { data: MixSlice[]; mode: ChartMode; selected: string | null; onSelect: (id: string | null) => void; total: number; totalLabel: string; anim: boolean }) {
  const th = theme(mode);
  const [hover, setHover] = useState<number | null>(null);
  const selIdx = data.findIndex((d) => d.id === selected);
  const active = hover ?? (selIdx >= 0 ? selIdx : undefined);
  const focus = active !== undefined ? data[active] : null;
  return (
    <div className="relative h-full w-full" aria-hidden="true">
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="86%"
            paddingAngle={2}
            rootTabIndex={-1}
            cornerRadius={4}
            stroke={th.surface}
            strokeWidth={2}
            isAnimationActive={anim}
            animationDuration={900}
            activeIndex={active}
            activeShape={ActiveSlice}
            onMouseEnter={(_, i) => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onClick={(_, i) => onSelect(data[i].id === selected ? null : data[i].id)}
            style={{ cursor: 'pointer', outline: 'none' }}
          >
            {data.map((d) => (
              <Cell key={d.id} fill={mode === 'light' ? d.light : d.color} opacity={selected && selected !== d.id && hover === null ? 0.35 : 1} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-3xl font-semibold tabular-nums text-ink">{focus ? focus.value : total}</span>
        <span className="max-w-[7rem] text-[11px] leading-tight text-ink-faint">{focus ? focus.name : totalLabel}</span>
      </div>
    </div>
  );
}

export function ComplianceChart({ data, t, anim, mode = 'dark' }: { data: { name: string; ok: number; soon: number; expired: number }[]; t: TFunction; anim: boolean; mode?: ChartMode }) {
  const th = theme(mode);
  const st = STATUS_C[mode];
  return (
    <ResponsiveContainer>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, left: 4, bottom: 0 }} barCategoryGap={6}>
        <XAxis type="number" {...axis} />
        <YAxis type="category" dataKey="name" {...axis} width={62} />
        <Tooltip content={<Tip />} cursor={{ fill: th.grid }} />
        <Bar dataKey="ok" stackId="a" name={t('dash.ok')} fill={st.ok} stroke={th.surface} strokeWidth={2} isAnimationActive={anim} />
        <Bar dataKey="soon" stackId="a" name={t('dash.soon')} fill={st.soon} stroke={th.surface} strokeWidth={2} isAnimationActive={anim} />
        <Bar dataKey="expired" stackId="a" name={t('dash.expired')} fill={st.expired} stroke={th.surface} strokeWidth={2} radius={[0, 4, 4, 0]} isAnimationActive={anim} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HoursChart({ data, t, anim, mode = 'dark' }: { data: { name: string; hours: number; color: string; light: string; contractor: string }[]; t: TFunction; anim: boolean; mode?: ChartMode }) {
  const th = theme(mode);
  return (
    <ResponsiveContainer>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={th.grid} strokeDasharray="4 4" />
        <XAxis dataKey="name" {...axis} interval={0} angle={-35} textAnchor="end" height={52} tick={{ fontSize: 10 }} />
        <YAxis {...axis} width={40} />
        <Tooltip content={<Tip unit={` ${t('dash.hoursUnit')}`} />} cursor={{ fill: th.grid }} />
        <Bar dataKey="hours" name={t('dash.hours').split('·')[0]} radius={[4, 4, 0, 0]} isAnimationActive={anim} animationDuration={800}>
          {data.map((h) => <Cell key={h.name} fill={mode === 'light' ? h.light : h.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ExpiringChart({ data, t, anim, mode = 'dark' }: { data: { label: string; induction: number; medical: number; licence: number }[]; t: TFunction; anim: boolean; mode?: ChartMode }) {
  const th = theme(mode);
  const dc = DOC_C[mode];
  return (
    <ResponsiveContainer>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={th.grid} strokeDasharray="4 4" />
        <XAxis dataKey="label" {...axis} tick={{ fontSize: 10 }} />
        <YAxis {...axis} width={40} allowDecimals={false} />
        <Tooltip content={<Tip />} cursor={{ fill: th.grid }} />
        <Bar dataKey="induction" stackId="d" name={t('dash.induction')} fill={dc.induction} stroke={th.surface} strokeWidth={2} isAnimationActive={anim} />
        <Bar dataKey="medical" stackId="d" name={t('dash.medical')} fill={dc.medical} stroke={th.surface} strokeWidth={2} isAnimationActive={anim} />
        <Bar dataKey="licence" stackId="d" name={t('dash.licence')} fill={dc.licence} stroke={th.surface} strokeWidth={2} radius={[4, 4, 0, 0]} isAnimationActive={anim} />
      </BarChart>
    </ResponsiveContainer>
  );
}
