// Text readout. Reads the simulation, never changes it.
import { speedOf, starSpeed, currentFrame, distFromCenter, targetInfo } from '../core/sim.js';
import { fmtDistance, fmtSpeed } from '../core/science.js';

export function createHud(el) {
  return {
    update(sim, input) {
      const s = sim.ship, R = sim.cfg.R, dist = distFromCenter(sim);
      let near = Infinity;
      let nearBody = null;
      for (const b of sim.world.bodies) {
        if (b.kind === 'star') continue;
        const d = Math.max(0, Math.hypot(b.x - s.x, b.y - s.y, b.z - s.z) - b.radius);   // to the surface, same as target range
        if (d < near) { near = d; nearBody = b; }
      }
      const frame = currentFrame(sim);   // what the speed is measured against: the body whose pull matters here, else the star
      const apName = sim.autopilot ? sim.world.bodies.find((b) => b.id === sim.autopilot.target).name : '';   // the selection can differ from this
      const star = sim.world.system.star, ti = targetInfo(sim), U = sim.cfg.UNITS_PER_AU, far = (v) => fmtDistance(v, U);
      el.innerHTML =
        `Speed ${fmtSpeed(speedOf(sim), U)} (${frame ? frame.name : 'star'})${input.cruise ? '  CRUISE' : ''}<br>` +
        (frame ? `Against the star: ${fmtSpeed(starSpeed(sim), U)}<br>` : '') +
        `Star: ${star.type}-type, ${sim.world.system.planets.length} planets, ${far(dist)} away<br>` +
        `Nearest: ${nearBody.name} ${far(near)}<br>` +
        `Time x${sim.clock.scale}<br>` +
        (sim.autopilot && sim.autopilot.mode === 'warp' ? `WARP: ${{ align: 'lining up on', charge: 'charging for', travel: 'travelling to' }[sim.autopilot.phase]} ${apName}${sim.autopilot.then === 'orbit' ? `, then ${sim.autopilot.ring} orbit` : ''}${sim.warping ? '' : ' (move or press X to cancel)'}<br>` : '') +
        (sim.autopilot && sim.autopilot.mode === 'align' ? `AUTOPILOT: ${sim.autopilot.arrived ? 'aligned with' : 'turning to face'} ${apName} (move or press X to cancel)<br>` : '') +
        (sim.autopilot && sim.autopilot.mode !== 'warp' && sim.autopilot.mode !== 'align' ? `AUTOPILOT: ${sim.autopilot.mode === 'orbit' ? (sim.autopilot.arrived ? `orbiting (${sim.autopilot.ring})` : `flying to ${sim.autopilot.ring} orbit`) : (sim.autopilot.arrived ? 'holding station at' : 'flying to')} ${apName} (move or press X to cancel)<br>` : '') +
        (ti ? `Target: ${ti.body.name}  range ${far(ti.range)}  bearing ${(ti.bearing * 180 / Math.PI).toFixed(0)}&deg;` : 'Target: none (click a planet or press T)') +
        (dist >= R - 0.01 ? '<br>At the edge of space' : '');
    },
  };
}
