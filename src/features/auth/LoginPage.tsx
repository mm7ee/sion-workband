import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { Lang, RoleId } from '@/data/types';
import { contractorById } from '@/data/generate';
import { Wordmark } from '@/components/Logo';
import { Avatar, PersonaAvatar } from '@/components/Avatar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Icon, type IconName } from '@/components/icons/Icon';
import { useApp, useHeadcount } from '@/store/useApp';
import { useTheme } from '@/lib/theme';
import { applyAccent, setLanguage } from '@/lib/actions';
import { CONTRACTOR_SELF, ROLES, ROLE_ACCENT, ROLE_ACCENT_LIGHT, ROLE_PERSON } from '@/lib/permissions';
import { DEMO_PASSWORD, demoEmail, forgetAccount, roleForEmail, setPicking, signIn, useSession } from '@/lib/session';
import { sfx } from '@/lib/audio';
import { loadShell } from '@/lib/preload';

const ORG = (role: RoleId): string =>
  role === 'contractor' ? contractorById(CONTRACTOR_SELF).name : role === 'client' ? 'Sion Global' : role === 'supervisor' ? 'Mabala Platinum' : 'Sion WorkBand';

const firstName = (r: RoleId): string => ROLE_PERSON[r].name.split(' ')[0];

const POINTS: [IconName, 'offline' | 'popia' | 'roles'][] = [['wifiOff', 'offline'], ['shield', 'popia'], ['users', 'roles']];

function LangSwitch() {
  const lang = useApp((s) => s.lang);
  return (
    <div className="flex rounded-full p-0.5 hairline" role="group" aria-label="Language">
      {(['en', 'fr'] as Lang[]).map((l) => (
        <button key={l} type="button" onClick={() => setLanguage(l)} aria-pressed={lang === l} className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase ${lang === l ? 'bg-accent text-onaccent' : 'text-ink-muted hover:text-ink'}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function LoginPage({ ready }: { ready: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme((s) => s.theme);
  const [selected, setSelected] = useState<RoleId | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hc = useHeadcount();
  const workers = useApp((s) => s.workers);
  const crew = useMemo(() => workers.filter((w) => w.siteId === 'ZA').slice(0, 5), [workers]);
  const timer = useRef<number>();
  const ids = { email: useId(), pw: useId(), err: useId(), hint: useId() };

  const accent = (r: RoleId) => `rgb(${(theme === 'light' ? ROLE_ACCENT_LIGHT : ROLE_ACCENT)[r]})`;

  const choose = (r: RoleId) => {
    setSelected(r);
    setEmail(demoEmail(r));
    setPassword(DEMO_PASSWORD);
    setError(null);
    applyAccent(r);
    sfx.click();
  };

  const lastRole = useSession((s) => s.lastRole);
  const picking = useSession((s) => s.picking);
  // the remembered account paints the page in its colour
  useEffect(() => {
    if (lastRole && !picking) applyAccent(lastRole);
  }, [lastRole, picking]);

  const go = (role: RoleId) => {
    if (timer.current) return;
    setBusy(true);
    applyAccent(role);
    // wait for the app chunk (normally prefetched already) with a short floor so the spinner doesn't flicker
    timer.current = 1;
    Promise.all([loadShell(), new Promise((r) => window.setTimeout(r, 220))])
      .then(() => signIn(role))
      .catch(() => {
        timer.current = undefined;
        setBusy(false);
        setError(t('login.loadFailed'));
      });
  };
  const spinner = <motion.span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.7, ease: 'linear' }} />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const role = roleForEmail(email);
    if (!email || !password) return setError(t('login.pick'));
    if (!role || password !== DEMO_PASSWORD) return setError(t('login.invalid'));
    setError(null);
    go(role);
  };

  return (
    <motion.div
      className="relative z-10 flex min-h-screen flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: ready ? 1 : 0 }}
      exit={{ opacity: 0, scale: 0.99, transition: { duration: 0.18 } }}
      transition={{ duration: 0.35 }}
    >
      <header className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Wordmark />
        <div className="flex items-center gap-2">
          <LangSwitch />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] items-center gap-10 px-5 pb-10 sm:px-8 lg:grid-cols-[1.05fr_minmax(0,1fr)] lg:gap-16">
        {/* brand panel */}
        <motion.section className="hidden lg:block" initial={{ opacity: 0, x: -16 }} animate={ready ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.1, duration: 0.5 }}>
          <p className="eyebrow">{t('login.eyebrow')}</p>
          <h2 className="mt-4 font-display text-[2.6rem] font-semibold leading-[1.08] tracking-tight">{t('login.title')}</h2>
          <p className="mt-4 max-w-md text-lg text-ink-muted">{t('login.sub')}</p>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map(([icon, key]) => (
              <li key={key} className="flex items-center gap-3 text-sm text-ink-muted">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Icon name={icon} size={17} /></span>
                {t(`login.points.${key}`)}
              </li>
            ))}
          </ul>
          <div className="glass mt-10 inline-flex items-center gap-4 py-3 pl-3 pr-5">
            <span className="flex -space-x-2.5">
              {crew.map((w) => <Avatar key={w.id} worker={w} size={34} />)}
            </span>
            <span className="leading-tight">
              <span className="flex items-center gap-1.5 text-sm font-semibold"><span className="pulse-dot h-2 w-2 rounded-full bg-green" />{t('login.live', { count: hc.onSite })}</span>
              <span className="block text-xs text-ink-faint">{t('login.liveSub', { count: hc.underground })}</span>
            </span>
          </div>
        </motion.section>

        {/* sign-in card */}
        <motion.section
          aria-labelledby="login-heading"
          className="glass-strong mx-auto w-full min-w-0 max-w-[460px] p-5 sm:p-8"
          initial={{ opacity: 0, y: 18 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.15, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <AnimatePresence mode="wait" initial={false}>
            {lastRole && !picking ? (
              <motion.div key="continue" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                <h1 id="login-heading" className="font-display text-2xl font-semibold tracking-tight">{t('login.welcomeBack')}</h1>
                <p className="mt-1.5 text-sm text-ink-muted">{t('login.continueLead')}</p>
                <div className="mt-6 flex flex-col items-center rounded-2xl px-5 py-6 text-center" style={{ boxShadow: `inset 0 0 0 1px ${accent(lastRole)}55`, background: 'rgb(var(--veil) / 0.03)' }} data-continue={lastRole}>
                  <PersonaAvatar role={lastRole} initials={ROLE_PERSON[lastRole].initials} size={76} ring={accent(lastRole)} />
                  <p className="mt-3 text-lg font-semibold">{ROLE_PERSON[lastRole].name}</p>
                  <p className="text-xs text-ink-faint">{demoEmail(lastRole)}</p>
                  <span className="mt-2 rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ color: accent(lastRole), background: accent(lastRole).replace(')', ' / 0.12)') }}>
                    {t(`roles.${lastRole}`)} · {ORG(lastRole)}
                  </span>
                </div>
                <button type="button" disabled={busy} onClick={() => go(lastRole)} className="btn-primary mt-5 w-full py-3 text-[15px] disabled:opacity-80">
                  {busy ? <>{spinner}{t('login.signingIn')}</> : <>{t('login.continueAs', { name: firstName(lastRole) })}<Icon name="chevron" size={14} strokeWidth={1.6} /></>}
                </button>
                <button type="button" disabled={busy} onClick={() => { setPicking(true); sfx.click(); }} className="btn-ghost mt-2.5 w-full py-3 text-[15px]" data-action="switch-account">
                  <Icon name="users" size={16} />{t('login.switch')}
                </button>
                <p className="mt-4 text-center text-xs text-ink-faint">
                  {t('login.notYou', { name: firstName(lastRole) })}{' '}
                  <button type="button" onClick={forgetAccount} className="font-medium text-ink-muted underline decoration-veil/30 underline-offset-2 hover:text-ink">{t('login.forget')}</button>
                </p>
              </motion.div>
            ) : (
              <motion.div key="picker" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.2 }}>
              {lastRole && (
                <button type="button" onClick={() => setPicking(false)} className="-ml-1 mb-3 inline-flex items-center gap-1 rounded-full px-1 py-0.5 text-xs font-medium text-ink-muted hover:text-ink">
                  <Icon name="chevron" size={12} className="rotate-180" />{t('login.back', { name: firstName(lastRole) })}
                </button>
              )}
              <h1 id="login-heading" className="font-display text-2xl font-semibold tracking-tight">{t(lastRole ? 'login.switchHeading' : 'login.heading')}</h1>
              <p className="mt-1.5 text-sm text-ink-muted">{t('login.lead')}</p>

              <fieldset className="mt-6 min-w-0">
                <legend className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-faint">{t('login.accounts')}</legend>
                <div className="space-y-2">
                  {ROLES.map((r) => {
                    const on = selected === r;
                    return (
                      <label
                        key={r}
                        data-account={r}
                        className={`group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 transition-[background-color,box-shadow] duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-orange ${on ? 'bg-veil/[0.05]' : 'hover:bg-veil/[0.04]'}`}
                        style={{ boxShadow: on ? `inset 0 0 0 1.5px ${accent(r)}` : 'inset 0 0 0 1px rgb(var(--veil) / 0.09)' }}
                      >
                        <input type="radio" name="account" value={r} checked={on} onChange={() => choose(r)} className="sr-only" />
                        <PersonaAvatar role={r} initials={ROLE_PERSON[r].initials} size={40} ring={accent(r)} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <span className="truncate text-sm font-semibold">{ROLE_PERSON[r].name}</span>
                            <span className="truncate text-xs font-medium" style={{ color: accent(r) }}>{t(`roles.${r}`)}</span>
                          </span>
                          <span className="block truncate text-xs text-ink-faint">{ORG(r)} · {t(`login.desc.${r}`)}</span>
                        </span>
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} style={{ background: accent(r), color: 'white' }}>
                          <Icon name="check" size={11} strokeWidth={2} />
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
                <div>
                  <label htmlFor={ids.email} className="mb-1.5 block text-xs font-medium text-ink-muted">{t('login.email')}</label>
                  <input
                    id={ids.email}
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(null); const r = roleForEmail(e.target.value); setSelected(r ?? null); }}
                    aria-invalid={!!error}
                    aria-describedby={error ? ids.err : undefined}
                    placeholder="name@workband.demo"
                    className="w-full rounded-xl bg-veil/[0.04] px-3.5 py-2.5 text-sm outline-none ring-1 ring-veil/10 transition-shadow placeholder:text-ink-faint focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label htmlFor={ids.pw} className="mb-1.5 block text-xs font-medium text-ink-muted">{t('login.password')}</label>
                  <div className="relative">
                    <input
                      id={ids.pw}
                      type={show ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(null); }}
                      aria-invalid={!!error}
                      aria-describedby={`${ids.hint}${error ? ` ${ids.err}` : ''}`}
                      className="w-full rounded-xl bg-veil/[0.04] py-2.5 pl-3.5 pr-11 text-sm outline-none ring-1 ring-veil/10 transition-shadow focus:ring-2 focus:ring-accent"
                    />
                    <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t('login.hide') : t('login.show')} aria-pressed={show} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-faint hover:bg-veil/[0.06] hover:text-ink">
                      <Icon name={show ? 'eyeOff' : 'eye'} size={16} />
                    </button>
                  </div>
                  <p id={ids.hint} className="mt-1.5 text-xs text-ink-faint">{t('login.hint', { pw: DEMO_PASSWORD })}</p>
                </div>
                {error && (
                  <p id={ids.err} role="alert" className="flex items-start gap-2 rounded-xl bg-red/10 px-3 py-2 text-xs font-medium text-red">
                    <Icon name="alert" size={14} className="mt-px" />{error}
                  </p>
                )}
                <button type="submit" disabled={busy} className="btn-primary w-full py-3 text-[15px] disabled:opacity-80">
                  {busy ? (
                    <>
                      <motion.span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.7, ease: 'linear' }} />
                      {t('login.signingIn')}
                    </>
                  ) : (
                    <>
                      {t('login.submit')}
                      <Icon name="chevron" size={14} strokeWidth={1.6} />
                    </>
                  )}
                </button>
              </form>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-5 flex items-center gap-2 border-t border-veil/10 pt-4 text-xs text-ink-faint">
            <Icon name="lock" size={13} />{t('login.note')}
          </p>
        </motion.section>
      </main>
    </motion.div>
  );
}
