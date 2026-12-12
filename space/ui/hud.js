// Text readout. Reads the simulation, never changes it.
import { speedOf, distFromCenter, targetInfo } from '../core/sim.js';
import { fmtDistance } from '../core/science.js';

export function createHud(el) {
  return {
    update(sim, input) {
      const s = sim.ship, R = sim.cfg.R, dist = distFromCenter(sim);
      let near = Infinity;
      let nearName = '';
      for (const b of sim.world.bodies) {
        if (b.kind === 'star') continue;
        const d = Math.max(0, Math.hypot(b.x - s.x, b.y - s.y, b.z - s.z) - b.radius);   // to the surface, same as target range
        if (d < near) { near = d; nearName = b.name; }
      }
      const star = sim.world.system.star, ti = targetInfo(sim), U = sim.cfg.UNITS_PER_AU, far = (v) => fmtDistance(v, U);
      // Warn when flying there the slow way would take ages
      const eta = sim.autopilot && ti && sim.autopilot.mode !== 'warp' ? ti.range / sim.cfg.CRUISE_SPEED : 0;
      el.innerHTML =
        `Speed ${speedOf(sim).toFixed(0)}${input.cruise ? '  CRUISE' : ''}<br>` +
        `Star: ${star.type}-type, ${sim.world.system.planets.length} planets, ${far(dist)} away<br>` +
        `Nearest: ${nearName} ${far(near)}<br>` +
        `Time x${sim.clock.scale}<br>` +
        (sim.autopilot && ti && sim.autopilot.mode === 'warp' ? `WARP: ${{ align: 'lining up on', charge: 'charging for', travel: 'travelling to' }[sim.autopilot.phase]} ${ti.body.name} (move or press X to cancel)<br>` : '') +
        (sim.autopilot && ti && sim.autopilot.mode !== 'warp' ? `AUTOPILOT: ${sim.autopilot.mode === 'orbit' ? (sim.autopilot.arrived ? `orbiting (${sim.autopilot.ring})` : `flying to ${sim.autopilot.ring} orbit`) : (sim.autopilot.arrived ? 'holding station at' : 'flying to')} ${ti.body.name} (move or press X to cancel)<br>` : '') +
        (ti ? `Target: ${ti.body.name}  range ${far(ti.range)}  bearing ${(ti.bearing * 180 / Math.PI).toFixed(0)}&deg;` : 'Target: none (click a planet or press T)') +
        (eta > 180 ? `<br>About ${eta > 5400 ? `${(eta / 3600).toFixed(0)} hours` : `${(eta / 60).toFixed(0)} minutes`} at cruise: use Warp to` : '') +
        (dist >= R - 0.01 ? '<br>At the edge of space' : '');
    },
  };
}
