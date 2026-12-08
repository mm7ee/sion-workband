import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '@/store/useApp';

const tone = { info: 'bg-accent', ok: 'bg-green', warn: 'bg-amber', err: 'bg-red' } as const;

export function Toasts() {
  const toasts = useApp((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed left-1/2 top-20 z-[70] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 520, damping: 34 }}
            className="glass-strong pointer-events-auto flex items-center gap-3 px-4 py-2.5 text-sm"
          >
            <span className={`h-2 w-2 rounded-full ${tone[t.tone]}`} />
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
