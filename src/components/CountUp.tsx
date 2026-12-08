import { animate, useMotionValue, useTransform, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useApp } from '@/store/useApp';
import { fmtNum } from '@/lib/format';

interface Props {
  value: number;
  digits?: number;
  suffix?: string;
  className?: string;
  duration?: number;
}
export function CountUp({ value, digits = 0, suffix = '', className, duration = 0.9 }: Props) {
  const lang = useApp((s) => s.lang);
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => fmtNum(v, lang, digits) + suffix);
  useEffect(() => {
    const c = animate(mv, value, { duration, ease: [0.2, 0.8, 0.2, 1] });
    return () => c.stop();
  }, [value, mv, duration]);
  return <motion.span className={className}>{text}</motion.span>;
}
