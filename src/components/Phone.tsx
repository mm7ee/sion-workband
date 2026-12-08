import type { ReactNode } from 'react';

/** Generic phone frame — no carrier or app branding */
export function Phone({ children, label, time }: { children: ReactNode; label: string; time: string }) {
  return (
    <div className="relative mx-auto w-[300px] shrink-0 rounded-[46px] bg-gradient-to-b from-[#2a3b55] to-[#121f33] p-[10px] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8),inset_0_0_0_1px_rgb(var(--veil)/0.12)]" role="group" aria-label={label}>
      <div className="night relative h-[600px] overflow-hidden rounded-[38px] bg-[#0a1424]">
        <div className="absolute left-1/2 top-2 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
        <div className="relative z-10 flex items-center justify-between px-7 pb-1 pt-3 font-mono text-[11px] text-white/80">
          <span>{time}</span>
          <span className="flex items-center gap-1" aria-hidden="true">
            <svg width="16" height="10" viewBox="0 0 16 10"><path d="M1 9h2V7H1zm4 0h2V5H5zm4 0h2V3H9zm4 0h2V1h-2z" fill="currentColor" /></svg>
            <svg width="20" height="10" viewBox="0 0 20 10"><rect x="0.5" y="0.5" width="17" height="9" rx="2.5" fill="none" stroke="currentColor" /><rect x="2" y="2" width="11" height="6" rx="1" fill="currentColor" /></svg>
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
