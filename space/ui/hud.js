// Text readout. Reads the simulation, never changes it.
import { speedOf, distFromCenter, targetInfo } from '../core/sim.js';

export function createHud(el) {
  return {
    update(sim, input) {
      const s = sim.ship, R = sim.cfg.R, dist = distFromCenter(sim);
      let near = Infinity;
      let nearName = '';
      for (const b of sim.world.bodies) {
        if (b.kind !== 'planet') continue;
        const d = Math.max(0, Math.hypot(b.x - s.x, b.y - s.y, b.z - s.z) - b.radius);   // to the surface, same as target range
        if (d < near) { near = d; nearName = b.name; }
      }
      const star = sim.world.system.star, ti = targetInfo(sim);
      el.innerHTML =
        `Speed ${speedOf(sim).toFixed(0)}${input.cruise ? '  CRUISE' : ''}<br>` +
        `Position ${s.x.toFixed(0)}, ${s.y.toFixed(0)}, ${s.z.toFixed(0)}<br>` +
        `Star: ${star.type}-type, ${sim.world.system.planets.length} planets, ${dist.toFixed(0)} away<br>` +
        `Nearest: ${nearName} ${near.toFixed(0)}<br>` +
        `Time x${sim.clock.scale}<br>` +
        (sim.autopilot && ti && sim.autopilot.mode === 'warp' ? `WARP: ${{ align: 'lining up on', charge: 'charging for', travel: 'travelling to' }[sim.autopilot.phase]} ${ti.body.name} (move or press X to cancel)<br>` : '') +
        (sim.autopilot && ti && sim.autopilot.mode !== 'warp' ? `AUTOPILOT: ${sim.autopilot.mode === 'orbit' ? (sim.autopilot.arrived ? `orbiting (${sim.autopilot.ring})` : `flying to ${sim.autopilot.ring} orbit`) : (sim.autopilot.arrived ? 'holding station at' : 'flying to')} ${ti.body.name} (move or press X to cancel)<br>` : '') +
        (ti ? `Target: ${ti.body.name}  range ${ti.range.toFixed(0)}  bearing ${(ti.bearing * 180 / Math.PI).toFixed(0)}&deg;` : 'Target: none (click a planet or press T)') +
        (dist >= R - 0.01 ? '<br>At the edge of space' : '');
    },
  };
}
