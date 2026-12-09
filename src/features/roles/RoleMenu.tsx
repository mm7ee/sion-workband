import { PersonaAvatar } from '@/components/Avatar';
import { useTheme } from '@/lib/theme';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/store/useApp';
import { ROLE_ACCENT, ROLE_ACCENT_LIGHT, ROLE_PERSON } from '@/lib/permissions';
import { demoEmail, signOut } from '@/lib/session';
import { navigate } from '@/lib/nav';
import { Icon } from '@/components/icons/Icon';

export function RoleMenu() {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const theme = useTheme((s) => s.theme);
  const setPermissions = useApp((s) => s.setPermissions);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-veil/5"
        aria-haspopup="menu"
        aria-label={`${ROLE_PERSON[role].name}, ${t(`roles.${role}`)}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        data-tour="role"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={role} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} transition={{ duration: 0.2 }} className="grid">
            <PersonaAvatar role={role} initials={ROLE_PERSON[role].initials} size={32} ring={`rgb(${(theme === 'light' ? ROLE_ACCENT_LIGHT : ROLE_ACCENT)[role]})`} />
          </motion.span>
        </AnimatePresence>
        <span className="hidden whitespace-nowrap text-left leading-tight 2xl:block">
          <span className="block text-xs text-ink-faint">{ROLE_PERSON[role].name}</span>
          <span className="block text-[13px] font-medium">{t(`roles.${role}`)}</span>
        </span>
        <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink-faint" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="glass-strong absolute right-0 top-12 z-50 w-64 origin-top-right p-1.5"
          >
            <div className="flex items-center gap-3 px-3 py-2.5">
              <PersonaAvatar role={role} initials={ROLE_PERSON[role].initials} size={40} ring={`rgb(${(theme === 'light' ? ROLE_ACCENT_LIGHT : ROLE_ACCENT)[role]})`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{ROLE_PERSON[role].name}</span>
                <span className="block truncate text-xs text-ink-faint">{demoEmail(role)}</span>
                <span className="mt-1 inline-block rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">{t(`roles.${role}`)}</span>
              </span>
            </div>
            <div className="my-1 h-px bg-veil/10" />
            <button
              role="menuitem"
              className="w-full rounded-xl px-3 py-2 text-left text-sm text-ink-muted hover:bg-veil/5 hover:text-ink"
              onClick={() => {
                setPermissions(true);
                setOpen(false);
              }}
            >
              <span className="flex items-center gap-2"><Icon name="shield" size={14} />{t('app.permissions')}</span>
            </button>
            <button
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-ink-muted hover:bg-veil/5 hover:text-ink"
              onClick={() => {
                setOpen(false);
                navigate('settings');
              }}
            >
              <Icon name="cog" size={14} />
              {t('shell.settings')}
            </button>
            <button
              role="menuitem"
              data-action="switch-account"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-ink-muted hover:bg-veil/5 hover:text-ink"
              onClick={() => {
                setOpen(false);
                signOut({ switchAccount: true });
              }}
            >
              <Icon name="users" size={14} />
              {t('login.switch')}
            </button>
            <button
              role="menuitem"
              data-action="sign-out"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-ink-muted hover:bg-veil/5 hover:text-red"
              onClick={() => {
                setOpen(false);
                signOut();
              }}
            >
              <Icon name="logout" size={14} />
              {t('login.signOut')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
