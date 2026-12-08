import { Icon } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/store/useApp';
import { CAPABILITIES, MATRIX, ROLES, type Access } from '@/lib/permissions';

const color: Record<Access, string> = {
  yes: 'text-green', no: 'text-ink-faint', ownSite: 'text-blue', ownStaff: 'text-blue', limited: 'text-amber', request: 'text-orange', read: 'text-violet',
};

export function PermissionsPanel() {
  const { t } = useTranslation();
  const open = useApp((s) => s.permissionsOpen);
  const role = useApp((s) => s.role);
  const close = useApp((s) => s.setPermissions);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] grid place-items-center bg-navy-950/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => close(false)}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="perm-title"
            className="glass-strong w-full max-w-3xl overflow-x-auto p-6"
            initial={{ y: 20, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 id="perm-title" className="font-display text-xl font-semibold">{t('roles2.matrixTitle')}</h3>
              <button className="btn-ghost px-3 py-1" onClick={() => close(false)} autoFocus>{t('common.close')}</button>
            </div>
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-faint">
                  <th className="py-2 font-medium" />
                  {ROLES.map((r) => (
                    <th key={r} className={`px-2 py-2 text-center font-medium ${r === role ? 'text-accent' : ''}`}>{t(`roles.${r}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CAPABILITIES.map((c, ri) => (
                  <tr key={c} className="border-t border-veil/5">
                    <td className="py-2.5 pr-3 text-ink-muted">{t(`roles2.cap.${c}`)}</td>
                    {ROLES.map((r, ci) => {
                      const a = MATRIX[c][r];
                      return (
                        <td key={r} className={`px-2 text-center ${r === role ? 'bg-accent/[0.07]' : ''}`}>
                          <motion.span
                            className={`inline-flex items-center gap-1 font-medium ${color[a]}`}
                            initial={{ opacity: 0, scale: 0.4 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.05 + ri * 0.05 + ci * 0.03, type: 'spring', stiffness: 500, damping: 22 }}
                          >
                            {a === 'yes' ? <Icon name="check" size={13} strokeWidth={1.6} label={t('roles2.access.yes', 'yes')} /> : a === 'no' ? '—' : <Icon name="pie" size={13} strokeWidth={1.4} />} <span className="text-xs">{a !== 'yes' && a !== 'no' ? t(`roles2.access.${a}`) : ''}</span>
                          </motion.span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
