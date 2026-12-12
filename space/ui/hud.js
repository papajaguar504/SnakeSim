// Text readout. Reads the simulation, never changes it.
import { speedOf, distFromCenter } from '../core/sim.js';

export function createHud(el) {
  return {
    update(sim, input) {
      const s = sim.ship, R = sim.cfg.R, dist = distFromCenter(sim);
      let near = Infinity;
      for (const b of sim.world.bodies) near = Math.min(near, Math.hypot(b.x - s.x, b.y - s.y, b.z - s.z));
      el.innerHTML =
        `Speed ${speedOf(sim).toFixed(0)}${input.cruise ? '  CRUISE' : ''}<br>` +
        `Position ${s.x.toFixed(0)}, ${s.y.toFixed(0)}, ${s.z.toFixed(0)}<br>` +
        `From center ${dist.toFixed(0)} / ${R}<br>` +
        `Nearest planet ${near.toFixed(0)}` +
        (dist >= R - 0.01 ? '<br>At the edge of space' : '');
    },
  };
}
