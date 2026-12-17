// Text readout. Reads the simulation, never changes it.
import { speedOf, currentFrame, distFromCenter, targetInfo } from '../core/sim.js';
import { fmtDistance, fmtSpeed, STARS } from '../core/science.js';
import { systemName, factionName } from '../core/lore.js';

export function createHud(el, banner) {
  let jump = null;   // the autopilot order being flown in warp, while it is
  const flash = (text) => {
    banner.textContent = text;
    banner.className = '';
    void banner.offsetWidth;   // restarts the fade if a message is still showing
    banner.className = 'show';
  };
  return {
    update(sim, input) {
      const now = sim.warping ? sim.autopilot : null;
      if (now !== jump) {
        if (now) flash('Entering warp...');
        else if (sim.autopilot === jump || !sim.autopilot) flash('Leaving warp...');   // the order carries on, or a held key just cancelled it
        else banner.className = '';   // Home started over
        jump = now;
      }
      const s = sim.ship, system = sim.world.system, R = sim.cfg.R, dist = distFromCenter(sim);
      let near = Infinity;
      let nearBody = null;
      for (const b of sim.world.bodies) {
        if (b.id === 0) continue;   // the main star (a companion can be the nearest body)
        const d = Math.max(0, Math.hypot(b.x - s.x, b.y - s.y, b.z - s.z) - b.radius);   // to the surface, same as target range
        if (d < near) { near = d; nearBody = b; }
      }
      const frame = currentFrame(sim);   // what the speed is measured against: the body whose pull matters here, else the star
      const apName = sim.autopilot ? sim.world.bodies.find((b) => b.id === sim.autopilot.target).name : '';   // the selection can differ from this
      const star = system.star, ti = targetInfo(sim), U = sim.cfg.UNITS_PER_AU, far = (v) => fmtDistance(v, U);
      el.innerHTML =
        `System: ${system.name || systemName(system.seed)}<br>` +
        `Star: ${star.type}, ${STARS[star.type].short}${system.companions.length ? ` + ${system.companions.map((c) => c.starType).join(' + ')}` : ''}<br>` +
        `Planets: ${system.planets.length}<br>` +
        `Faction: ${factionName(system)}<br>` +
        (ti ? `Target: ${ti.body.name}  range ${far(ti.range)}  bearing ${(ti.bearing * 180 / Math.PI).toFixed(0)}&deg;<br>` : 'Target: none (click a planet or press T)<br>') +
        `Speed ${fmtSpeed(speedOf(sim), U)} (${frame ? frame.name : 'star'})${input.cruise ? '  CRUISE' : ''}<br>` +
        (nearBody ? `Nearest: ${nearBody.name} ${far(near)}<br>` : 'Nearest: none (no planet in this system)<br>') +
        (sim.autopilot && sim.autopilot.mode === 'warp' ? `WARP: ${{ align: 'lining up on', charge: 'charging for', travel: 'travelling to' }[sim.autopilot.phase]} ${apName}${sim.autopilot.then === 'orbit' ? `, then ${sim.autopilot.ring} orbit` : ''}${sim.warping ? '' : ' (move or press X to cancel)'}<br>` : '') +
        (sim.autopilot && sim.autopilot.mode === 'align' ? `AUTOPILOT: ${sim.autopilot.arrived ? 'aligned with' : 'turning to face'} ${apName} (move or press X to cancel)<br>` : '') +
        (sim.autopilot && sim.autopilot.mode !== 'warp' && sim.autopilot.mode !== 'align' ? `AUTOPILOT: ${sim.autopilot.mode === 'orbit' ? (sim.autopilot.arrived ? `orbiting (${sim.autopilot.ring})` : `flying to ${sim.autopilot.ring} orbit`) : (sim.autopilot.arrived ? 'holding station at' : 'flying to')} ${apName} (move or press X to cancel)<br>` : '') +
        (dist >= R - 0.01 ? 'At the edge of space' : '');
    },
  };
}
