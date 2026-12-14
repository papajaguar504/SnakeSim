// Seeded random numbers. One master seed, a separate stream per subsystem.
export function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Derive a stream seed from the master seed and a label, so subsystems never share a stream.
export function deriveSeed(master, label) {
  let h = 2166136261 ^ master;
  for (let i = 0; i < label.length; i++) { h ^= label.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Uniform random point inside a sphere of radius r.
export function randInSphere(rand, r) {
  for (;;) {
    const x = rand() * 2 - 1, y = rand() * 2 - 1, z = rand() * 2 - 1;
    if (x * x + y * y + z * z <= 1) return { x: x * r, y: y * r, z: z * r };
  }
}

// The master seed named in a web address's query, such as "?seed=123". Only whole numbers that fit in 32 bits count,
// because larger ones would repeat earlier systems. Anything else gives the fallback.
export function seedFromQuery(query, fallback) {
  const match = /[?&]seed=(\d+)(?=&|$)/.exec(query);
  const seed = match ? Number(match[1]) : NaN;
  return seed <= 0xFFFFFFFF ? seed : fallback;
}
