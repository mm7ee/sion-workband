import i18n from '@/i18n';
import type { Lang, RoleId } from '@/data/types';
import { contractorById } from '@/data/generate';
import { CONTRACTOR_SELF, ROLES, ROLE_ACCENT, ROLE_ACCENT_LIGHT } from './permissions';
import { useApp } from '@/store/useApp';
import { sfx } from './audio';

export function setLanguage(lang: Lang): void {
  const s = useApp.getState();
  if (s.lang === lang) return;
  s.setLang(lang);
  void i18n.changeLanguage(lang);
  document.documentElement.lang = lang;
  document.body.classList.remove('lang-fade');
  void document.body.offsetWidth; // restart animation
  document.body.classList.add('lang-fade');
  window.setTimeout(() => document.body.classList.remove('lang-fade'), 420);
}
export const toggleLanguage = (): void => setLanguage(useApp.getState().lang === 'en' ? 'fr' : 'en');

/** Paint the UI in a role's accent (both theme steps). */
export function applyAccent(role: RoleId): void {
  document.documentElement.style.setProperty('--accent-d', ROLE_ACCENT[role]);
  document.documentElement.style.setProperty('--accent-l', ROLE_ACCENT_LIGHT[role]);
}

export function switchRole(role: RoleId): void {
  const s = useApp.getState();
  s.setRole(role);
  applyAccent(role);
  const name = i18n.t(`roles.${role}`);
  const text = role === 'contractor'
    ? i18n.t('app.viewingAsOrg', { role: name, org: contractorById(CONTRACTOR_SELF).name })
    : role === 'client'
      ? i18n.t('app.viewingAsOrg', { role: name, org: 'Sion Global' })
      : i18n.t('app.viewingAs', { role: name });
  s.toast(text, 'info');
  sfx.click();
}
export const cycleRole = (): void => {
  const r = useApp.getState().role;
  switchRole(ROLES[(ROLES.indexOf(r) + 1) % ROLES.length]);
};

export function setOfflineMode(off: boolean): void {
  useApp.getState().setOffline(off);
  document.body.classList.toggle('is-offline', off);
  if (off) sfx.snap();
}
export const toggleOffline = (): void => setOfflineMode(!useApp.getState().offline);
