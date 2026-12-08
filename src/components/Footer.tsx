import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/Logo';

export function Footer() {
  const { t } = useTranslation();
  return (
    <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 pb-10 sm:px-6 lg:px-10">
      <footer className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-veil/10 pt-8 text-sm text-ink-faint sm:flex-row">
        <span className="flex items-center gap-2"><Logo size={22} /> Sion WorkBand · {t('app.demoBadge')}</span>
        <span className="flex flex-col items-center gap-1 sm:items-end">
          <span>{t('arch.prepared')}</span>
          <span className="text-xs">
            <a className="underline decoration-veil/30 underline-offset-2 hover:text-ink" href="https://www.streamlinehq.com" target="_blank" rel="noopener">Free icons from Streamline</a>
            {' '}(CC BY 4.0) · {t('app.photoCredit')}
          </span>
        </span>
      </footer>
    </div>
  );
}
