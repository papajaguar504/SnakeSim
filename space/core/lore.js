// Invented names: factions and system designations. Pure data; none of this comes from science (the Commander's design).
import { deriveSeed } from './rng.js';

// Colours are for later: the sky of a held system will match its faction.
export const FACTIONS = Object.freeze({
  mandate: { name: 'Mandate of God',        colors: ['yellow', 'white', 'gold'] },
  river:   { name: 'People of the River',   colors: ['green', 'blue', 'black'] },
  shogun:  { name: 'Shogunate 3072',        colors: ['red', 'black', 'white'] },
  united:  { name: 'The United Systems of Man', colors: ['purple', 'white', 'black'] },
  hive:    { name: 'The Noringian Hive',    colors: ['green', 'gold', 'white'] },
});

// Nothing claims a system yet, so every system reads Unclaimed.
export const factionName = (system) => FACTIONS[system.faction]?.name ?? 'Unclaimed';

// A catalogue-style designation, the same every time for the same seed.
export const systemName = (seed) => `SS-${String(deriveSeed(seed, 'designation') % 10000).padStart(4, '0')}`;
