import type { RoleId, Worker } from './types';
import { SEED, hash } from './generate';

/**
 * Portraits are synthetic (SFHQ dataset, MIT): none of them depicts a real person.
 * Files live in /public/avatars as m00–m28 (men), f00–f14 (women), w00–w02 (men, for Afrikaans names).
 */
const POOL = { m: 29, f: 15, w: 3 } as const;
type Pool = keyof typeof POOL;

/** faces reserved for the four role personas so they never double as a worker */
const PERSONA: Record<RoleId, string> = { admin: 'f04', client: 'm07', contractor: 'f05', supervisor: 'f09' };
const RESERVED = new Set(Object.values(PERSONA));

const FEMALE = new Set([
  'Lerato', 'Naledi', 'Zanele', 'Lindiwe', 'Nomsa', 'Palesa', 'Refilwe', 'Busisiwe', 'Thandiwe', 'Dineo', 'Ntombi',
  'Grâce', 'Espérance', 'Christelle', 'Merveille', 'Bénédicte', 'Chantal', 'Patience', 'Sylvie', 'Nadège', 'Clarisse',
  'Natasha', 'Precious', 'Memory', 'Charity', 'Bupe', 'Tiwonge',
]);
/** names used for either gender: decided per worker, deterministically */
const UNISEX = new Set(['Mpho', 'Ayanda', 'Neo', 'Karabo', 'Katlego', 'Kagiso', 'Gloire', 'Mutale', 'Chileshe', 'Given', 'Bwalya', 'Mwansa', 'Kasonde', 'Musonda']);
const AFRIKAANS = new Set(['Johan', 'Pieter']);

const poolFor = (w: Worker): Pool => {
  if (AFRIKAANS.has(w.first)) return 'w';
  if (FEMALE.has(w.first)) return 'f';
  if (UNISEX.has(w.first)) return hash(w.id) % 3 === 0 ? 'f' : 'm';
  return 'm';
};

const BASE = `${import.meta.env.BASE_URL}avatars/`;
const files = (p: Pool) => Array.from({ length: POOL[p] }, (_, i) => `${p}${String(i).padStart(2, '0')}`).filter((f) => !RESERVED.has(f));

/** Faces are dealt in rotation per gender, so neighbouring rows rarely repeat a face. */
const ASSIGNED: Map<string, string> = (() => {
  const decks = { m: files('m'), f: files('f'), w: files('w') };
  const next = { m: 0, f: 0, w: 0 };
  const out = new Map<string, string>();
  for (const w of SEED.workers) {
    const p = poolFor(w);
    out.set(w.id, decks[p][next[p]++ % decks[p].length]);
  }
  return out;
})();

export const avatarUrl = (w: Worker): string => `${BASE}${ASSIGNED.get(w.id) ?? 'm00'}.webp`;
export const personaAvatarUrl = (r: RoleId): string => `${BASE}${PERSONA[r]}.webp`;
