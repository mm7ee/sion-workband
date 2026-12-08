import { useMemo } from 'react';
import { Rng } from '@/data/rng';

/** Faint topographic contour lines that suggest mine terrain (seeded, static) */
export function Contours() {
  const paths = useMemo(() => {
    const r = new Rng(9);
    const out: string[] = [];
    const centers = [[0.3, 0.35], [0.75, 0.6], [0.55, 0.15]];
    for (const [cx, cy] of centers) {
      const phase = r.float() * 6;
      for (let k = 1; k <= 9; k++) {
        const pts: string[] = [];
        const base = k * 58;
        for (let a = 0; a <= 64; a++) {
          const t = (a / 64) * Math.PI * 2;
          const wob = 1 + 0.18 * Math.sin(t * 3 + phase + k * 0.3) + 0.08 * Math.sin(t * 5 - k * 0.5);
          pts.push(`${(cx * 1600 + Math.cos(t) * base * wob * 1.3).toFixed(1)},${(cy * 1000 + Math.sin(t) * base * wob).toFixed(1)}`);
        }
        out.push(`M${pts.join('L')}Z`);
      }
    }
    return out;
  }, []);
  return (
    <svg className="bg-contours h-[120%] w-[120%]" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#14A89B" strokeWidth={i % 9 === 4 ? 1.2 : 0.6} />
      ))}
    </svg>
  );
}
