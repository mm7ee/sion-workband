import type Lenis from 'lenis';
import { create } from 'zustand';
import { SECTION_ORDER, type SectionId } from './permissions';

/* ───────── in-app navigation ─────────
 * One page at a time: Overview, a section, or Settings. The view lives in the URL hash (#/gate)
 * so reload, back/forward and shared links all work without a router.
 */
export type View = 'home' | 'settings' | SectionId;
const VIEWS: readonly string[] = ['home', 'settings', ...SECTION_ORDER];
export const isView = (v: string): v is View => VIEWS.includes(v);

const fromHash = (): View => {
  const h = typeof location === 'undefined' ? '' : location.hash.replace(/^#\/?/, '');
  return isView(h) ? h : 'home';
};

export const useNav = create<{ view: View }>(() => ({ view: fromHash() }));

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null): void => {
  lenis = l;
};

function toTop(): void {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
}

export function navigate(view: View, { replace = false }: { replace?: boolean } = {}): void {
  const cur = useNav.getState().view;
  const url = view === 'home' ? location.pathname + location.search : `#/${view}`;
  if (replace) history.replaceState(null, '', url);
  else if (cur !== view) history.pushState(null, '', url);
  if (cur === view) return;
  useNav.setState({ view });
  toTop();
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const v = fromHash();
    if (v === useNav.getState().view) return;
    useNav.setState({ view: v });
    toTop();
  });
}

/**
 * Go to a page (`gate`, `settings`, `hero` → Overview) or, for any other id,
 * smooth-scroll to that element on the current page.
 */
export function scrollToSection(id: string, opts: { immediate?: boolean; duration?: number; offset?: number } = {}): void {
  const v = id === 'hero' ? 'home' : id;
  if (isView(v)) {
    navigate(v);
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  const offset = opts.offset ?? -80;
  if (lenis) lenis.scrollTo(el, { offset, duration: opts.duration ?? 1.2, immediate: opts.immediate });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: opts.immediate ? 'auto' : 'smooth' });
}
