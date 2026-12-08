import { useTranslation } from 'react-i18next';
import type { Compliance } from '@/data/generate';

const styles: Record<Compliance | 'blocked', string> = {
  ok: 'bg-green/15 text-green',
  soon: 'bg-amber/15 text-amber',
  expired: 'bg-red/15 text-red',
  blocked: 'bg-red/20 text-red',
};
export function StatusChip({ status }: { status: Compliance | 'blocked' }) {
  const { t } = useTranslation();
  const label = status === 'ok' ? t('register.compliant') : status === 'soon' ? t('register.expiring') : status === 'expired' ? t('register.expired') : t('register.blocked');
  return (
    <span className={`chip ${styles[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
