import { Icon } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/store/useApp';
import { access } from '@/lib/permissions';
import { Section } from '@/components/Section';
import { Console } from './Console';

export function DashboardSection() {
  const { t } = useTranslation();
  const role = useApp((s) => s.role);
  const scope = access(role, 'dashboards');
  const scopeLabel = scope === 'ownStaff' ? t('scope.ownStaff') : scope === 'ownSite' ? t('scope.ownSite') : role === 'client' ? t('scope.mine') : t('scope.all');
  return (
    <Section
      id="dashboard"
      eyebrow={t('dash.eyebrow')}
      title={t('dash.title')}
      sub={t('dash.sub')}
      aside={
        <AnimatePresence mode="wait">
          <motion.span key={scopeLabel} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="chip inline-flex items-center gap-1.5 bg-accent/15 text-accent"><Icon name="hierarchy" size={13} />{scopeLabel}</motion.span>
        </AnimatePresence>
      }
    >
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.985 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: '-8%' }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>
        <Console />
      </motion.div>
    </Section>
  );
}
