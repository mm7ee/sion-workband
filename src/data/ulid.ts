const ENC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
let lastTs = 0;
let lastRand: number[] = [];

/** Monotonic ULID (Crockford base32, 48-bit time + 80-bit randomness) */
export function ulid(ts: number = Date.now(), rand: () => number = Math.random): string {
  let time = '';
  let t = ts;
  for (let i = 0; i < 10; i++) {
    time = ENC[t % 32] + time;
    t = Math.floor(t / 32);
  }
  let r: number[];
  if (ts === lastTs && lastRand.length) {
    r = [...lastRand];
    for (let i = r.length - 1; i >= 0; i--) {
      if (r[i] < 31) {
        r[i]++;
        break;
      }
      r[i] = 0;
    }
  } else {
    r = Array.from({ length: 16 }, () => Math.floor(rand() * 32));
  }
  lastTs = ts;
  lastRand = r;
  return time + r.map((n) => ENC[n]).join('');
}
