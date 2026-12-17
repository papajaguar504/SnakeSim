// Wires the pieces together: input -> fixed-step simulation -> drawing and HUD.
import { CONFIG } from './core/config.js';
import { createSim, step, newGame, engageJump, finishJump, stopShip, cycleTarget, setTarget, engageAutopilot, engageOrbit, engageWarp, engageAlign, cancelAutopilot } from './core/sim.js';
import { createView } from './render/view.js';
import { createControls } from './input/controls.js';
import { createHud } from './ui/hud.js';
import { createMenu } from './ui/menu.js';
import { createDetails } from './ui/details.js';
import { createList } from './ui/list.js';
import { createMap, mapSwitch } from './ui/map.js';
import { createJumpFx } from './ui/jumpfx.js';
import { bodyDetails } from './core/science.js';
import { seedFromQuery } from './core/rng.js';
import { generateGalaxy } from './core/galaxy.js';
import { wormholeLinks, loadSystem } from './core/wormholes.js';

// The galaxy and its wormhole network (Generation-Rules.md, Galaxy). The game opens in CONFIG.START_SYSTEM, which is the home system.
// ?seed=123 opens that system instead; one that is in the galaxy comes with its wormholes, any other has none.
const galaxy = generateGalaxy(), links = wormholeLinks(galaxy);
const homeSeed = galaxy.systems[CONFIG.START_SYSTEM].seed;
const wanted = galaxy.systems.find((e) => e.seed === seedFromQuery(location.search, homeSeed));
const open = wanted ? loadSystem(galaxy, links, wanted.index) : null;
const sim = open ? createSim(open.seed, CONFIG, open.record, open.wormholes, open.index) : createSim(seedFromQuery(location.search, homeSeed));
newGame(sim);
let view = createView(sim, document.body);
const controls = createControls(view.dom, document.getElementById('pad'));
const hud = createHud(document.getElementById('hud'), document.getElementById('warpmsg'));
const details = createDetails(document.body);
// One place for orders, whether they come from the right-click menu or the map's console
function order(action, id, ring) {
  if (action === 'cancel') { cancelAutopilot(sim); return; }
  if (action === 'details') {   // looking something up never changes the target or the autopilot
    const body = sim.world.bodies.find((b) => b.id === id);
    details.show(body.name, bodyDetails(body, sim.world, sim.cfg));
    return;
  }
  if (action === 'align') { engageAlign(sim, id); return; }
  if (sim.warping || sim.jump) return;   // a menu opened before the warp or jump started
  setTarget(sim, id);
  if (action === 'jump') engageJump(sim); else if (action === 'warp') engageWarp(sim); else if (action === 'fly') engageAutopilot(sim); else engageOrbit(sim, ring);
}
const jumpfx = createJumpFx(document.body);
const menu = createMenu(document.body, order);
const bodyById = (id) => sim.world.bodies.find((b) => b.id === id);
const list = createList(document.body, (id) => setTarget(sim, id), (id, x, y) => menu.open(x, y, bodyById(id), !!sim.autopilot, sim.warping || !!sim.jump));
document.getElementById('listbutton').addEventListener('click', (e) => { e.currentTarget.blur(); list.toggle(); });
const map = createMap(document.body, { onSelect: (id) => setTarget(sim, id), onOrder: order });
const toggleMap = mapSwitch({ map, controls, list, menu, details });
document.getElementById('mapbutton').addEventListener('click', (e) => { e.currentTarget.blur(); toggleMap(sim); });
const startOver = () => { if (sim.jump?.phase === 'transition') return; newGame(sim); view.snap(); menu.close(); };
// Home button: from another system, reload without ?seed= ; already there, start over like the Home key
document.getElementById('homebutton').addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (sim.jump?.phase === 'transition') return;   // ignored while the jump carries the ship
  if (sim.seed === homeSeed) startOver(); else location.assign(location.pathname);
});

// A jump replaced the world: draw, list and map are built again for the new system, on the same canvas
function newSystem() {
  const renderer = view.renderer;
  view.dispose();
  view = createView(sim, document.body, renderer);
  list.reset(); map.restart(); menu.close(); details.close();
}
let loaded = null, overlayShown = false;   // the next system, loaded once the first frame of the transition has been drawn

let acc = 0, last = performance.now();
view.renderer.setAnimationLoop((now) => {
  const frame = Math.min((now - last) / 1000, 0.25); last = now;

  const cmds = controls.takeCommands();
  if (sim.jump?.phase === 'transition') Object.assign(cmds, { reset: false, stop: false, map: false, list: false, go: false, orbit: false, pick: null, menu: null, target: [] });   // nothing but the overlay while the jump carries the ship
  if (cmds.reset) startOver();
  if (cmds.stop) stopShip(sim);
  if (cmds.center) { if (map.isOpen()) map.reset(); else view.centerCamera(); }
  view.zoom(controls.takeZoom());
  if (cmds.map) toggleMap(sim);
  if (cmds.list && !map.isOpen()) list.toggle();
  for (const c of cmds.target) { if (c === 'cycle') cycleTarget(sim); else setTarget(sim, null); }
  if (cmds.go) engageAutopilot(sim);
  if (cmds.orbit) engageOrbit(sim);
  if (cmds.pick) { const id = view.pick(sim, cmds.pick.x, cmds.pick.y); if (id !== null) setTarget(sim, id); }
  if (cmds.menu) {
    const id = view.pick(sim, cmds.menu.x, cmds.menu.y);
    if (id !== null) menu.open(cmds.menu.x, cmds.menu.y, sim.world.bodies.find((b) => b.id === id), !!sim.autopilot, sim.warping || !!sim.jump);
  }

  // Fixed-step simulation: always advances in equal slices, however fast the screen refreshes
  const input = controls.sample();
  acc += frame;
  let n = 0;
  while (acc >= CONFIG.STEP && n < CONFIG.MAX_STEPS_PER_FRAME) {
    step(sim, input, CONFIG.STEP);
    input.steerYaw = input.steerPitch = 0;   // mouse steering is applied once
    acc -= CONFIG.STEP; n++;
  }
  if (n === CONFIG.MAX_STEPS_PER_FRAME) acc = 0;   // too far behind: drop the backlog

  if (sim.jump && map.isOpen()) toggleMap(sim);   // the console is closed once a jump begins
  if (sim.jump?.phase === 'transition') {
    if (!loaded && overlayShown) loaded = loadSystem(galaxy, links, sim.jump.to);
    const version = sim.worldVersion;
    if (finishJump(sim, loaded) && sim.worldVersion !== version) { newSystem(); loaded = null; overlayShown = false; jumpfx.hide(); }
  }
  view.render(sim, acc / CONFIG.STEP, frame, controls.takeLook());
  if (sim.jump?.phase === 'transition') { jumpfx.draw(sim.jump.toName, sim.jump.t, CONFIG.JUMP.minSeconds); overlayShown = true; }
  hud.update(sim, input);
  list.update(sim);
  map.update(sim);
});
