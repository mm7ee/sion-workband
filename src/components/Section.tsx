import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface Props {
  id: string;
  eyebrow: string;
  title: string;
  sub?: string;
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}
export function Section({ id, eyebrow, title, sub, children, aside, className = '' }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`relative z-10 mx-auto w-full max-w-[1400px] scroll-mt-20 px-4 py-20 sm:px-6 lg:px-10 lg:py-28 ${className}`}>
      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-10%' }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          className="max-w-3xl"
        >
          <p className="eyebrow mb-3">{eyebrow}</p>
          <h2 id={`${id}-title`} className="h-section">{title}</h2>
          {sub && <p className="mt-4 max-w-2xl text-base text-ink-muted sm:text-lg">{sub}</p>}
        </motion.div>
        {aside}
      </div>
      {children}
    </section>
  );
}
