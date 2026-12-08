import { useState } from 'react';
import type { RoleId, Worker } from '@/data/types';
import { contractorById, initials } from '@/data/generate';
import { avatarUrl, personaAvatarUrl } from '@/data/avatars';

interface Props {
  worker: Worker;
  size?: number;
  /** ring colour; defaults to the worker's contractor colour */
  ring?: string;
}

function Face({ src, fallback, size, ring }: { src: string; fallback: string; size: number; ring: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-navy-800 font-display font-semibold text-ink-muted"
      style={{ width: size, height: size, fontSize: size * 0.36, boxShadow: `0 0 0 2px rgb(var(--navy-900)), 0 0 0 ${size >= 48 ? 4 : 3.5}px ${ring}` }}
      aria-hidden="true"
    >
      {failed ? (
        fallback
      ) : (
        <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} className="h-full w-full object-cover" />
      )}
    </span>
  );
}

/** Synthetic portrait (no real person), ringed in the contractor colour. Decorative: the name is always shown beside it. */
export function Avatar({ worker, size = 36, ring }: Props) {
  return <Face src={avatarUrl(worker)} fallback={initials(worker)} size={size} ring={ring ?? contractorById(worker.contractorId).color} />;
}

/** Portrait for the signed-in role persona (top bar, console). */
export function PersonaAvatar({ role, initials: ini, size = 32, ring = 'rgb(var(--accent))' }: { role: RoleId; initials: string; size?: number; ring?: string }) {
  return <Face src={personaAvatarUrl(role)} fallback={ini} size={size} ring={ring} />;
}
