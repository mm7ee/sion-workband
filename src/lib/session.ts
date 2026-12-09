import { create } from 'zustand';
import i18n from '@/i18n';
import type { RoleId } from '@/data/types';
import { useApp } from '@/store/useApp';
import { ROLES, ROLE_PERSON } from './permissions';
import { navigate } from './nav';
import { applyAccent } from './actions';
import { sfx } from './audio';

/** Demo sign-in. Tab-scoped: a refresh keeps you in, a new visit starts at the login page. */
const KEY = 'sion-session';

export const DEMO_PASSWORD = 'demo2026';
export const demoEmail = (role: RoleId): string => `${ROLE_PERSON[role].name.toLowerCase().replace(/\s+/g, '.')}@workband.demo`;
export const roleForEmail = (email: string): RoleId | undefined => ROLES.find((r) => demoEmail(r) === email.trim().toLowerCase());

const read = (): RoleId | null => {
  try {
    const r = sessionStorage.getItem(KEY) as RoleId | null;
    return r && ROLES.includes(r) ? r : null;
  } catch {
    return null;
  }
};

const LAST = 'sion-last-account';
const readLast = (): RoleId | null => {
  try {
    const r = localStorage.getItem(LAST) as RoleId | null;
    return r && ROLES.includes(r) ? r : null;
  } catch {
    return null;
  }
};

/**
 * role: who is signed in (null = login page).
 * lastRole: the account used last on this device — the login page offers "Continue as …".
 * picking: the login page shows the account picker instead of the "Continue as" card.
 */
export const useSession = create<{ role: RoleId | null; lastRole: RoleId | null; picking: boolean }>(() => ({ role: null, lastRole: readLast(), picking: false }));
export const setPicking = (picking: boolean): void => useSession.setState({ picking });

/** forget the remembered account on this device */
export function forgetAccount(): void {
  try {
    localStorage.removeItem(LAST);
  } catch {
    /* ignore */
  }
  useSession.setState({ lastRole: null, picking: true });
}

/** restore a session from this tab (called once at startup) */
export function restoreSession(): void {
  const r = read();
  if (!r) return;
  useApp.getState().setRole(r);
  applyAccent(r);
  useSession.setState({ role: r });
}

export function signIn(role: RoleId): void {
  try {
    sessionStorage.setItem(KEY, role);
    localStorage.setItem(LAST, role);
  } catch {
    /* private mode: session lasts until reload */
  }
  const s = useApp.getState();
  s.setRole(role);
  applyAccent(role);
  navigate('home', { replace: true });
  window.scrollTo(0, 0);
  useSession.setState({ role, lastRole: role, picking: false });
  s.toast(i18n.t('login.welcome', { name: ROLE_PERSON[role].name.split(' ')[0], role: i18n.t(`roles.${role}`) }), 'ok');
  sfx.chime();
}

/** sign out; `switchAccount` opens the login page on the account picker */
export function signOut({ switchAccount = false }: { switchAccount?: boolean } = {}): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  useApp.getState().setPermissions(false);
  window.scrollTo(0, 0);
  useSession.setState({ role: null, picking: switchAccount });
  sfx.click();
}
