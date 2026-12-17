// The galaxy: exactly CONFIG.GALAXY.COUNT systems from one master seed, with every world and star kind present at least once and
// one Genesis system (docs/vault/Generation-Rules.md, "Galaxy"; Commander 2026-12-16). A galaxy holds seeds only: a full system comes
// from `systemOf`. Pure and deterministic: the same master seed always gives the same galaxy. Records are never edited here; claims
// by factions or the player belong in separate maps keyed by index.
import { CONFIG } from './config.js';
import { rng, deriveSeed } from './rng.js';
import { TYPES } from './planets.js';
import { STARS } from './science.js';
import { generateSystem } from './system.js';
import { generateGenesis } from './genesis.js';
import { systemName } from './lore.js';

// Everything that must appear at least once: every world type that is built (Helium and Eyeball were dropped; rogue planets come
// with travel between stars), every star kind, and the combinations.
export const REQUIRED_TAGS = Object.freeze([
  ...Object.keys(TYPES).map((t) => `world:${t}`),
  ...Object.keys(STARS).map((s) => `star:${s}`),
  'combo:pair', 'combo:triple', 'combo:circumbinary',
]);

// The kinds a system has.
export function systemTags(sys) {
  const tags = new Set([`star:${sys.star.type}`]);
  for (const p of sys.planets) tags.add(`world:${p.type}`);
  if (sys.asteroid) tags.add('world:asteroid');
  if (sys.companions.length === 1) tags.add('combo:pair');
  if (sys.companions.length >= 2) tags.add('combo:triple');
  if (sys.planetsRound === 'both') tags.add('combo:circumbinary');
  return tags;
}

// The full system record for an index of a galaxy.
export function systemOf(galaxy, index, cfg = CONFIG) {
  const entry = galaxy.systems[index];
  return entry.genesis ? generateGenesis(entry.seed, cfg) : generateSystem(entry.seed, cfg);
}

// Build the galaxy, then check it (the check also runs in tests/galaxy.test.js). Throws if a kind cannot be placed.
export function generateGalaxy(masterSeed = CONFIG.GALAXY.MASTER_SEED, cfg = CONFIG) {
  const G = cfg.GALAXY, required = G.required ?? REQUIRED_TAGS;
  const genesis = Math.floor(rng(deriveSeed(masterSeed, 'galaxy/genesis'))() * G.COUNT);
  const seeds = Array.from({ length: G.COUNT }, (_, i) => deriveSeed(masterSeed, `galaxy/system/${i}`));
  const tagsOf = (seed, i) => systemTags(i === genesis ? generateGenesis(seed, cfg) : generateSystem(seed, cfg));
  const tags = seeds.map(tagsOf);
  const count = new Map();
  const add = (set, by) => { for (const t of set) count.set(t, (count.get(t) ?? 0) + by); };
  tags.forEach((set) => add(set, 1));

  for (const tag of required) {
    if (count.get(tag) > 0) continue;
    // The missing kind: try seeds from its own stream until one has it, then put it in a slot nobody needs (not Genesis, and not
    // the only holder of any kind), so no other kind goes missing.
    let found = null;
    for (let n = 0; n < G.MAX_REDRAWS && !found; n++) {
      const seed = deriveSeed(masterSeed, `galaxy/redraw/${tag}/${n}`), set = systemTags(generateSystem(seed, cfg));
      if (set.has(tag)) found = { seed, set };
    }
    if (!found) throw new Error(`galaxy: no system with "${tag}" found in ${G.MAX_REDRAWS} tries`);
    const pick = rng(deriveSeed(masterSeed, `galaxy/slot/${tag}`));
    let slot = -1;
    for (let n = 0; n < 100 * G.COUNT && slot < 0; n++) {
      const i = Math.floor(pick() * G.COUNT);
      if (i !== genesis && [...tags[i]].every((t) => count.get(t) > 1)) slot = i;
    }
    if (slot < 0) throw new Error(`galaxy: no slot free to hold "${tag}"`);
    add(tags[slot], -1);
    seeds[slot] = found.seed;
    tags[slot] = found.set;
    add(found.set, 1);
  }

  const missing = required.filter((t) => !(count.get(t) > 0));
  if (missing.length) throw new Error(`galaxy: still missing ${missing.join(', ')}`);
  return {
    version: G.VERSION, masterSeed,
    systems: seeds.map((seed, index) => ({ index, seed, genesis: index === genesis, name: index === genesis ? cfg.GENESIS.name : systemName(seed), faction: null })),
  };
}
