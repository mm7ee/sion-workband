import type { SiteId } from '@/data/types';

/** Simplified SVG flags (Windows does not render flag emoji) */
export function Flag({ site, size = 18 }: { site: SiteId; size?: number }) {
  const h = (size * 2) / 3;
  return (
    <svg width={size} height={h} viewBox="0 0 30 20" className="shrink-0 rounded-[3px]" aria-hidden="true">
      {site === 'ZA' && (
        <>
          <rect width="30" height="10" fill="#E03C31" />
          <rect y="10" width="30" height="10" fill="#001489" />
          <path d="M0 0 13 10 0 20" fill="#fff" />
          <path d="M0 4 14 10 0 16" fill="#007749" stroke="#007749" />
          <path d="M10 6.5H30v7H10z" fill="#fff" />
          <path d="M11 8H30v4H11z" fill="#007749" />
          <path d="M0 2.5 10.5 10 0 17.5" fill="#FFB81C" />
          <path d="M0 4.2 8.3 10 0 15.8" fill="#000" />
        </>
      )}
      {site === 'CD' && (
        <>
          <rect width="30" height="20" fill="#007FFF" />
          <path d="M0 17 25 0h5v3L5 20H0z" fill="#F7D618" />
          <path d="M0 18.4 27 0h3v1.6L3 20H0z" fill="#CE1021" />
          <path d="m6 2 .9 2.6h2.7l-2.2 1.6.8 2.6L6 7.2 3.8 8.8l.8-2.6-2.2-1.6h2.7z" fill="#F7D618" />
        </>
      )}
      {site === 'ZM' && (
        <>
          <rect width="30" height="20" fill="#198A00" />
          <rect x="19" y="8" width="3.6" height="12" fill="#DE2010" />
          <rect x="22.6" y="8" width="3.7" height="12" fill="#000" />
          <rect x="26.3" y="8" width="3.7" height="12" fill="#EF7D00" />
          <path d="M22 4.5c1.5-1 3.5-1 5 0-1 .2-1.8.8-2.5 1.6-.7-.8-1.5-1.4-2.5-1.6z" fill="#EF7D00" />
        </>
      )}
      <rect width="30" height="20" fill="none" style={{ stroke: 'rgb(var(--veil) / 0.25)' }} />
    </svg>
  );
}
