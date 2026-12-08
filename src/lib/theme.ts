import { create } from 'zustand';
import { sfx } from './audio';

export type Theme = 'light' | 'dark';
const KEY = 'sion-theme';
const META: Record<Theme, string> = { light: '#F6F3ED', dark: '#071428' };

/** The class on <html> is set by an inline script in index.html before first paint (default: light). */
const initial = (): Theme => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light');

export const useTheme = create<{ theme: Theme }>(() => ({ theme: initial() }));

type VT = { startViewTransition?: (cb: () => void) => unknown };

/**
 * Theme switch, built to stay fast on a heavy page:
 * - the CSS swap is one class change on <html> (no per-element transitions);
 * - where supported, a View Transition cross-fades a GPU snapshot, so the fade costs ~nothing;
 * - heavy React consumers (charts, 3D scenes) read the theme via useDeferredValue and re-render after paint.
 */
export function setTheme(theme: Theme): void {
  const html = document.documentElement;
  if (useTheme.getState().theme === theme && html.classList.contains(theme)) return;
  const apply = () => {
    html.classList.toggle('light', theme === 'light');
    html.classList.toggle('dark', theme === 'dark');
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as Document & VT;
  if (!reduce && typeof doc.startViewTransition === 'function') doc.startViewTransition(apply);
  else apply();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme]);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode: theme still applies for this visit */
  }
  useTheme.setState({ theme });
  sfx.click();
}

export const toggleTheme = (): void => setTheme(useTheme.getState().theme === 'light' ? 'dark' : 'light');
