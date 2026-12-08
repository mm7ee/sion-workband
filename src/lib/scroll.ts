import type Lenis from 'lenis';
import { isAllMounted, mountAll } from '@/components/LazyMount';

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null): void => {
  lenis = l;
};
export function scrollToSection(id: string, opts: { immediate?: boolean; duration?: number; offset?: number } = {}): void {
  if (!isAllMounted()) {
    mountAll();
    // wait for the deferred sections to lay out before measuring the target
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToSection(id, opts)));
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: opts.offset ?? -64, duration: opts.duration ?? 1.2, immediate: opts.immediate });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (opts.offset ?? -64), behavior: opts.immediate ? 'auto' : 'smooth' });
}
