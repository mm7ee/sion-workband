interface Props {
  size?: number;
  pulse?: boolean;
  className?: string;
}
/** Rounded-pill wristband outline with an orange NFC dot */
export function Logo({ size = 32, pulse = false, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="6" y="18" width="52" height="28" rx="14" fill="none" stroke="#14A89B" strokeWidth="4.5" />
      <circle cx="40" cy="32" r="5.5" fill="#F28C28" className={pulse ? 'pulse-dot' : undefined} />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <Logo size={30} />
      <span className="font-display text-[17px] font-semibold tracking-tight">
        Sion <span className="text-teal">WorkBand</span>
      </span>
    </span>
  );
}
