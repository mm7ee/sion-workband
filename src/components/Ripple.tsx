interface Props {
  color?: string;
  rings?: number;
  className?: string;
  duration?: number;
}
/** Concentric NFC ripple rings — the recurring motion motif */
export function Ripple({ color = 'rgb(var(--accent))', rings = 3, className = '', duration = 2.2 }: Props) {
  return (
    <span className={`pointer-events-none absolute inset-0 ${className}`} style={{ color }} aria-hidden="true">
      {Array.from({ length: rings }, (_, i) => (
        <span key={i} className="ripple-ring" style={{ animationDelay: `${(i * duration) / rings}s`, animationDuration: `${duration}s` }} />
      ))}
    </span>
  );
}
