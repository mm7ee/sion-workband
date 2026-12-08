/** Console icons — thin wrapper over the shared Streamline Core set. */
import { Icon as Base, type IconName } from '@/components/icons/Icon';

export type { IconName };

/** `strokeWidth` is accepted in the console's old 24-grid units and mapped to the 14-grid. */
export function Icon({ name, size = 18, className = '', strokeWidth = 1.8 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  return <Base name={name} size={size} className={className} strokeWidth={(strokeWidth * 14) / 24} />;
}
