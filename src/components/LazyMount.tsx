import { useEffect, useRef, useState, type ReactNode } from 'react';

let allMounted = false;
const listeners = new Set<() => void>();
/** Mount every deferred section (first interaction, tour start, programmatic navigation). */
export function mountAll(): void {
  if (allMounted) return;
  allMounted = true;
  listeners.forEach((l) => l());
}
export const isAllMounted = (): boolean => allMounted;

/** Renders a same-id placeholder until the section approaches the viewport — keeps startup light. */
export function LazyMount({ id, minHeight, children }: { id: string; minHeight: number; children: ReactNode }) {
  const [mounted, setMounted] = useState(allMounted);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (mounted) return;
    const on = () => setMounted(true);
    listeners.add(on);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && on(), { rootMargin: '1000px 0px' });
    if (ref.current) io.observe(ref.current);
    return () => {
      listeners.delete(on);
      io.disconnect();
    };
  }, [mounted]);
  if (mounted) return <>{children}</>;
  return <section id={id} ref={ref} style={{ minHeight }} aria-busy="true" />;
}
