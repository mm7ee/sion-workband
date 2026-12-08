import { Icon } from '@/components/icons/Icon';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/store/useApp';
import { toggleOffline } from '@/lib/actions';

export function LinkStatus() {
  const { t } = useTranslation();
  const offline = useApp((s) => s.offline);
  const queued = useApp((s) => s.queue.length);
  return (
    <button
      onClick={toggleOffline}
      className="glass-strong fixed bottom-4 right-4 z-[55] flex items-center gap-2.5 !rounded-full px-4 py-2 text-sm"
      data-tour="link"
    >
      <span className="relative grid h-3 w-3 place-items-center">
        <span className={`absolute inset-0 rounded-full ${offline ? 'bg-red' : 'bg-green'} ${offline ? '' : 'animate-ping'} opacity-60`} />
        <span className={`relative h-2 w-2 rounded-full ${offline ? 'bg-red' : 'bg-green'}`} />
      </span>
      <span className="hidden text-ink-faint sm:inline">{t('app.linkStatus')}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={String(offline)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className={`font-semibold ${offline ? 'text-red' : 'text-green'}`}>
          {offline ? t('app.offline') : t('app.online')}
        </motion.span>
      </AnimatePresence>
      {offline && queued > 0 && <span className="rounded-full bg-orange/20 px-1.5 font-mono text-[11px] text-orange"><Icon name="lock" size={10} className="-mt-0.5 mr-1 align-middle" />{queued}</span>}
    </button>
  );
}
