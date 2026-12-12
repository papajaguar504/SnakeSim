// Text readout. Reads the simulation, never changes it.
import { speedOf, distFromCenter } from '../core/sim.js';

export function createHud(el) {
  return {
    update(sim, input) {
      const s = sim.ship, R = sim.cfg.R, dist = distFromCenter(sim);
      let near = Infinity;
      let nearName = '';
      for (const b of sim.world.bodies) {
        if (b.kind !== 'planet') continue;
        const d = Math.hypot(b.x - s.x, b.y - s.y, b.z - s.z);
        if (d < near) { near = d; nearName = b.name; }
      }
      const star = sim.world.system.star;
      el.innerHTML =
        `Speed ${speedOf(sim).toFixed(0)}${input.cruise ? '  CRUISE' : ''}<br>` +
        `Position ${s.x.toFixed(0)}, ${s.y.toFixed(0)}, ${s.z.toFixed(0)}<br>` +
        `Star: ${star.type}-type, ${sim.world.system.planets.length} planets, ${dist.toFixed(0)} away<br>` +
        `Nearest: ${nearName} ${near.toFixed(0)}<br>` +
        `Time x${sim.clock.scale}` +
        (dist >= R - 0.01 ? '<br>At the edge of space' : '');
    },
  };
}
