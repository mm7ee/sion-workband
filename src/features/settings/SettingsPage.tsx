import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@/components/icons/Icon';
import { PersonaAvatar } from '@/components/Avatar';
import { Flag } from '@/components/Flag';
import { SITES } from '@/data/generate';
import type { Lang, SiteId } from '@/data/types';
import { setLanguage, setOfflineMode } from '@/lib/actions';
import { canSee, ROLE_PERSON } from '@/lib/permissions';
import { demoEmail, signOut } from '@/lib/session';
import { setTheme, useTheme, type Theme } from '@/lib/theme';
import { useApp } from '@/store/useApp';

const rise = (i: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay: 0.05 * i, ease: [0.2, 0.8, 0.2, 1] } });

function Card({ i, id, icon, title, sub, children }: { i: number; id: string; icon: IconName; title: string; sub: string; children: ReactNode }) {
  return (
    <motion.section {...rise(i)} aria-labelledby={`set-${id}`} className="glass overflow-hidden">
      <header className="flex items-start gap-3 border-b border-veil/[0.07] px-5 py-4 sm:px-6">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/[0.12] text-accent"><Icon name={icon} size={15} /></span>
        <div>
          <h2 id={`set-${id}`} className="font-display text-[15px] font-semibold text-ink">{title}</h2>
          <p className="text-[13px] text-ink-muted">{sub}</p>
        </div>
      </header>
      <div className="divide-y divide-veil/[0.07]">{children}</div>
    </motion.section>
  );
}

function Row({ label, desc, children, id }: { label: string; desc?: string; children: ReactNode; id?: string }) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="min-w-0">
        <p id={id} className="text-sm font-medium text-ink">{label}</p>
        {desc && <p className="text-[13px] text-ink-faint">{desc}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({ on, onChange, labelledBy }: { on: boolean; onChange: (v: boolean) => void; labelledBy: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-labelledby={labelledBy} onClick={() => onChange(!on)} className={`relative flex h-6 w-11 items-center rounded-full p-0.5 transition-colors duration-200 ${on ? 'bg-accent' : 'bg-veil/15'}`}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 36 }} className={`h-5 w-5 rounded-full bg-white shadow ${on ? 'ml-auto' : ''}`} />
    </button>
  );
}

function ThemeCard({ value, current, label }: { value: Theme; current: Theme; label: string }) {
  const dark = value === 'dark';
  const active = value === current;
  return (
    <button type="button" onClick={() => setTheme(value)} aria-pressed={active} className={`group w-36 rounded-xl p-1.5 text-left transition-shadow ${active ? 'shadow-[inset_0_0_0_2px_rgb(var(--accent))]' : 'hairline hover:shadow-[inset_0_0_0_1px_rgb(var(--veil)/0.25)]'}`}>
      <span className="block overflow-hidden rounded-lg" style={{ background: dark ? '#0B1E3A' : '#F6F3ED' }} aria-hidden="true">
        <span className="flex h-16">
          <span className="w-7 border-r" style={{ background: dark ? '#10284A' : '#FFFFFF', borderColor: dark ? '#1E3A60' : '#E4DED4' }} />
          <span className="flex-1 space-y-1.5 p-2">
            <span className="block h-1.5 w-10 rounded-full" style={{ background: dark ? '#A6B8D2' : '#485264' }} />
            <span className="flex gap-1">
              <span className="block h-5 flex-1 rounded" style={{ background: dark ? '#10284A' : '#FFFFFF' }} />
              <span className="block h-5 flex-1 rounded" style={{ background: dark ? '#10284A' : '#FFFFFF' }} />
            </span>
            <span className="block h-1.5 w-6 rounded-full bg-accent" />
          </span>
        </span>
      </span>
      <span className="flex items-center justify-between px-1 pb-0.5 pt-2 text-[13px] font-medium text-ink">
        {label}
        {active && <Icon name="checkCircle" size={14} className="text-accent" />}
      </span>
    </button>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const theme = useTheme((s) => s.theme);
  const role = useApp((s) => s.role);
  const lang = useApp((s) => s.lang);
  const muted = useApp((s) => s.muted);
  const setMuted = useApp((s) => s.setMuted);
  const siteId = useApp((s) => s.siteId);
  const setSite = useApp((s) => s.setSite);
  const offline = useApp((s) => s.offline);
  const setShortcuts = useApp((s) => s.setShortcuts);
  const setPermissions = useApp((s) => s.setPermissions);
  const person = ROLE_PERSON[role];

  const replayIntro = () => {
    try {
      localStorage.removeItem('sion-seen');
    } catch {
      /* private mode */
    }
    useApp.getState().toast(t('shell.set.introDone'), 'info');
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <motion.div {...rise(0)} className="mb-8">
        <p className="eyebrow mb-2">{t('shell.workspace')}</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.1rem]">{t('shell.set.title')}</h1>
        <p className="mt-1.5 text-ink-muted">{t('shell.set.sub')}</p>
      </motion.div>

      <div className="space-y-6">
        <Card i={1} id="account" icon="users" title={t('shell.set.account')} sub={t('shell.set.accountSub')}>
          <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <PersonaAvatar role={role} initials={person.initials} size={52} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{person.name}</p>
              <p className="truncate text-[13px] text-ink-faint">{demoEmail(role)}</p>
              <span className="mt-1.5 inline-block rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">{t(`roles.${role}`)}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-[13px]" onClick={() => setPermissions(true)}><Icon name="shield" size={14} />{t('shell.set.permissions')}</button>
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-[13px]" onClick={() => signOut({ switchAccount: true })}><Icon name="swap" size={14} />{t('login.switch')}</button>
              <button type="button" className="btn-ghost px-3.5 py-1.5 text-[13px] hover:!text-red" onClick={() => signOut()}><Icon name="logout" size={14} />{t('login.signOut')}</button>
            </div>
          </div>
        </Card>

        <Card i={2} id="prefs" icon="cog" title={t('shell.set.prefs')} sub={t('shell.set.prefsSub')}>
          <Row label={t('shell.set.appearance')} desc={t('shell.set.appearanceSub')}>
            <div className="flex gap-3" role="group" aria-label={t('shell.set.appearance')}>
              <ThemeCard value="light" current={theme} label={t('shell.set.light')} />
              <ThemeCard value="dark" current={theme} label={t('shell.set.dark')} />
            </div>
          </Row>
          <Row label={t('shell.set.language')} desc={t('shell.set.languageSub')}>
            <div className="seg !flex-nowrap" role="group" aria-label={t('shell.set.language')}>
              {([['en', 'English'], ['fr', 'Français']] as [Lang, string][]).map(([l, name]) => (
                <button key={l} type="button" onClick={() => setLanguage(l)} aria-pressed={lang === l} lang={l} className={`relative rounded-full px-4 py-1.5 text-[13px] font-semibold ${lang === l ? 'text-onaccent' : 'text-ink-muted hover:text-ink'}`}>
                  {lang === l && <motion.span layoutId="set-lang" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                  <span className="relative">{name}</span>
                </button>
              ))}
            </div>
          </Row>
          <Row id="set-sound" label={t('shell.set.sound')} desc={t('shell.set.soundSub')}>
            <Switch on={!muted} onChange={(v) => setMuted(!v)} labelledBy="set-sound" />
          </Row>
        </Card>

        <Card i={3} id="site" icon="map" title={t('shell.set.site')} sub={t('shell.set.siteSub')}>
          <div className="grid gap-3 px-5 py-5 sm:grid-cols-3 sm:px-6" role="radiogroup" aria-labelledby="set-site">
            {SITES.map((s) => {
              const on = s.id === siteId;
              return (
                <button key={s.id} type="button" role="radio" aria-checked={on} onClick={() => setSite(s.id as SiteId)} className={`flex items-center gap-3 rounded-xl p-3 text-left transition-shadow ${on ? 'bg-accent/[0.08] shadow-[inset_0_0_0_2px_rgb(var(--accent))]' : 'hairline hover:bg-veil/[0.04]'}`}>
                  <Flag site={s.id} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{s.name}</span>
                    <span className="block truncate text-xs text-ink-faint">{s.place}, {s.country}</span>
                  </span>
                  {on && <Icon name="checkCircle" size={15} className="shrink-0 text-accent" />}
                </button>
              );
            })}
          </div>
        </Card>

        <Card i={4} id="demo" icon="play" title={t('shell.set.demo')} sub={t('shell.set.demoSub')}>
          {canSee(role, 'offline') && (
            <Row id="set-offline" label={t('shell.set.offline')} desc={t('shell.set.offlineSub')}>
              <Switch on={offline} onChange={setOfflineMode} labelledBy="set-offline" />
            </Row>
          )}
          <Row label={t('shell.set.shortcuts')} desc={t('shell.set.shortcutsSub')}>
            <button type="button" className="btn-ghost px-3.5 py-1.5 text-[13px]" onClick={() => setShortcuts(true)}><kbd className="font-mono text-[11px]">?</kbd>{t('shell.set.show')}</button>
          </Row>
          <Row label={t('shell.set.intro')} desc={t('shell.set.introSub')}>
            <button type="button" className="btn-ghost px-3.5 py-1.5 text-[13px]" onClick={replayIntro}><Icon name="sync" size={14} />{t('shell.set.introBtn')}</button>
          </Row>
        </Card>
      </div>
    </div>
  );
}
