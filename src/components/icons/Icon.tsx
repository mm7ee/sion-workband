import { ICONS, type IconName } from './streamline';

export type { IconName };

/**
 * Streamline Core icon (CC BY 4.0, streamlinehq.com). Inherits currentColor; decorative by default.
 * Pass `label` when the icon is the only content conveying meaning.
 */
export function Icon({ name, size = 16, className = '', strokeWidth = 1.1, label }: { name: IconName; size?: number; className?: string; strokeWidth?: number; label?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      strokeWidth={strokeWidth}
      className={`inline-block shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
