/**
 * Loading strategy:
 * - The login page ships alone; the signed-in app (sections, charts, 3D) is a separate chunk.
 * - While the user is on the login page, we fetch that chunk and the 3D engine in idle time,
 *   so by the time they press "Sign in" everything is already downloaded and parsed.
 * - Sign-in waits for the chunk (usually already there) instead of a fixed delay.
 */
export const loadShell = () => import('@/AppShell');

type Idle = (cb: () => void, opts?: { timeout: number }) => number;
const onIdle = (cb: () => void, timeout = 1200): void => {
  const ric = (window as unknown as { requestIdleCallback?: Idle }).requestIdleCallback;
  if (ric) ric(cb, { timeout });
  else window.setTimeout(cb, 300);
};

let warmed = false;
export function warmApp(): void {
  if (warmed) return;
  warmed = true;
  onIdle(() => {
    loadShell()
      .then(() => {
        // first screen after sign-in is the 3D hero; next most likely are the gate and the charts
        onIdle(() => void import('@/scenes/HeroScene'));
        onIdle(() => void import('@/scenes/GateScene'), 4000);
        onIdle(() => void import('@/features/dashboard/Charts'), 4000);
      })
      .catch(() => {
        warmed = false; // offline or a failed fetch — try again next time
      });
  });
}
