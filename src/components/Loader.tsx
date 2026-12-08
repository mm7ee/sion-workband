import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  onDone: () => void;
  reduced: boolean;
}

/**
 * Particle-assembled 3D wristband. Uses a tiny hand-rolled perspective projection on a 2D canvas
 * so it paints instantly (no WebGL bundle needed) and finishes in < 1.8 s.
 */
export function Loader({ onDone, reduced }: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.getElementById('boot')?.remove();
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    // targets on a stadium-shaped band (two straight runs + two semicircles), with thickness
    const N = window.innerWidth < 768 ? 900 : 1600;
    const R = 1;
    const L = 1.25;
    const per = 2 * L + 2 * Math.PI * R;
    type P = { sx: number; sy: number; sz: number; tx: number; ty: number; tz: number; d: number; c: number };
    const pts: P[] = [];
    for (let i = 0; i < N; i++) {
      let s = Math.random() * per;
      let x: number;
      let y: number;
      let nx: number;
      let ny: number;
      if (s < L) { x = -L / 2 + s; y = R; nx = 0; ny = 1; }
      else if ((s -= L) < Math.PI * R) { const a = Math.PI / 2 - s / R; x = L / 2 + Math.cos(a) * R; y = Math.sin(a) * R; nx = Math.cos(a); ny = Math.sin(a); }
      else if ((s -= Math.PI * R) < L) { x = L / 2 - s; y = -R; nx = 0; ny = -1; }
      else { s -= L; const a = -Math.PI / 2 - s / R; x = -L / 2 + Math.cos(a) * R; y = Math.sin(a) * R; nx = Math.cos(a); ny = Math.sin(a); }
      const off = (Math.random() - 0.5) * 0.12;
      const z = (Math.random() - 0.5) * 0.7;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const rad = 3 + Math.random() * 3;
      pts.push({
        sx: rad * Math.sin(ph) * Math.cos(th), sy: rad * Math.sin(ph) * Math.sin(th), sz: rad * Math.cos(ph),
        tx: x + nx * off, ty: y + ny * off, tz: z, d: Math.random() * 0.35, c: Math.random(),
      });
    }
    const start = performance.now();
    // Timeline (ms): band assembles 0→ASM, NFC pulse ASM→ASM+PULSE, fade over the last FADE.
    const ASM = 460;
    const PULSE = 300;
    const FADE = 200;
    const TOTAL = reduced ? 320 : 820;
    let skipped = false;
    const skip = () => { skipped = true; };
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('keydown', skip, { once: true });
    let raf = 0;
    const ease = (x: number) => 1 - Math.pow(1 - x, 3);
    const frame = (now: number) => {
      const el = now - start;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      const scale = Math.min(W, H) * 0.2;
      const rotY = -0.6 + (el / 1000) * 0.9;
      const rotX = 0.35;
      const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      const assemble = reduced ? 1 : Math.min(1, el / ASM);
      const fade = el > TOTAL - FADE ? Math.max(0, (TOTAL - el) / FADE) : 1;
      for (const p of pts) {
        const k = ease(Math.max(0, Math.min(1, (assemble - p.d) / (1 - p.d))));
        let x = p.sx + (p.tx - p.sx) * k;
        let y = p.sy + (p.ty - p.sy) * k;
        let z = p.sz + (p.tz - p.sz) * k;
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        const y1 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        x = x1; y = y1; z = z2;
        const persp = 4 / (4 + z);
        const px = W / 2 + x * scale * persp;
        const py = H / 2 + y * scale * persp;
        const a = (0.35 + 0.65 * k) * fade * (0.6 + 0.4 * persp);
        ctx.fillStyle = p.c > 0.94 ? `rgba(242,140,40,${a})` : `rgba(${20 + 40 * p.c},${168 + 30 * p.c},155,${a})`;
        const s = (1.1 + persp * 0.8) * dpr;
        ctx.fillRect(px, py, s, s);
      }
      // NFC dot pulse once assembled
      if (assemble >= 1) {
        const pe = reduced ? 1 : Math.max(0, Math.min(1, (el - ASM) / PULSE));
        const x1 = 0.62 * cy;
        const z1 = -0.62 * sy;
        const persp = 4 / (4 + z1 * cx);
        const px = W / 2 + x1 * scale * persp;
        const py = H / 2 - z1 * sx * scale * persp;
        const r0 = 9 * dpr;
        ctx.fillStyle = `rgba(242,140,40,${fade})`;
        ctx.beginPath();
        ctx.arc(px, py, r0, 0, Math.PI * 2);
        ctx.fill();
        if (pe < 1) {
          ctx.strokeStyle = `rgba(242,140,40,${(1 - pe) * fade})`;
          ctx.lineWidth = 2 * dpr;
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            ctx.arc(px, py, r0 + (pe + k * 0.25) * 70 * dpr, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        const g = ctx.createRadialGradient(px, py, 0, px, py, r0 * 5);
        g.addColorStop(0, `rgba(242,140,40,${0.35 * fade})`);
        g.addColorStop(1, 'rgba(242,140,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - r0 * 5, py - r0 * 5, r0 * 10, r0 * 10);
      }
      if (el < TOTAL && !skipped) raf = requestAnimationFrame(frame);
      else {
        if (wrap.current) wrap.current.style.opacity = '0';
        window.setTimeout(onDone, 140);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [onDone, reduced]);

  return (
    <div ref={wrap} className="fixed inset-0 z-[100] bg-navy-950 transition-opacity duration-150" role="progressbar" aria-label={t('loader.label')} aria-busy="true">
      <canvas ref={ref} className="h-full w-full" />
    </div>
  );
}
