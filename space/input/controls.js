// Turns keyboard, mouse and touch into the simulation's input object. No game logic lives here.
import { VIEW } from '../core/config.js';

const HANDLED = ['w','a','s','d','r','f',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift'];
const norm = (k) => (k.length === 1 ? k.toLowerCase() : k);

export function createControls(canvas, pad) {
  const keys = new Set();
  let dragMode = null, lastX = 0, lastY = 0;
  let steerYaw = 0, steerPitch = 0, lookYaw = 0, lookPitch = 0;
  let wantReset = false, wantStop = false, wantWarp = 0, wantGo = false, wantOrbit = false, wantCenter = false, wantList = false, wheel = 0, wantTarget = [], wantPick = null, downX = 0, downY = 0;
  let resting = false, wantMenu = null;   // resting: the right button is down and the mouse has not moved 5 px yet

  addEventListener('keydown', (e) => {
    const k = norm(e.key);
    if (k === 'Home') { wantReset = true; e.preventDefault(); return; }
    if (k === 'x') { wantStop = true; return; }
    if (k === 't') { wantTarget.push('cycle'); return; }
    if (k === 'g') { wantGo = true; return; }
    if (k === 'o') { wantOrbit = true; return; }
    if (k === 'c') { wantCenter = true; return; }
    if (k === 'l') { wantList = true; return; }
    if (k === 'Escape') { wantTarget.push('clear'); return; }
    if (k === '.') { wantWarp = 1; return; }
    if (k === ',') { wantWarp = -1; return; }
    if (HANDLED.includes(k)) { keys.add(k); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(norm(e.key)));
  addEventListener('blur', () => keys.clear());

  // Mouse: right-drag steers the ship, left-drag orbits the camera. Touch has no right button, so it steers.
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (dragMode) return;
    dragMode = (e.pointerType === 'mouse' && e.button === 0) ? 'look' : 'steer';
    lastX = downX = e.clientX; lastY = downY = e.clientY;
    resting = e.pointerType === 'mouse' && e.button === 2;
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
  });
  const stopDrag = () => { dragMode = null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointermove', (e) => {
    if (!dragMode) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) { stopDrag(); return; }   // the button was released without us seeing it: never stay stuck in a drag
    if (resting) {   // hand jitter is not steering; lastX stays at the press point, so no motion is lost
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 5) return;
      resting = false;
    }
    const dx = (e.clientX - lastX) * VIEW.LOOK_SENS, dy = (e.clientY - lastY) * VIEW.LOOK_SENS;
    if (dragMode === 'steer') { steerYaw -= dx; steerPitch -= dy; } else { lookYaw -= dx; lookPitch -= dy; }
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    // A left click that barely moved is a pick, not a camera drag
    if (dragMode === 'look' && Math.hypot(e.clientX - downX, e.clientY - downY) < 5) wantPick = { x: e.clientX, y: e.clientY };
    // A right click that barely moved asks for the menu
    if (dragMode === 'steer' && resting && Math.hypot(e.clientX - downX, e.clientY - downY) < 5) wantMenu = { x: e.clientX, y: e.clientY };
    stopDrag();
  });
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('lostpointercapture', stopDrag);
  addEventListener('pointerup', stopDrag);      // released anywhere, even outside the page
  addEventListener('blur', stopDrag);

  // Mouse wheel: camera zoom. Firefox can report lines rather than pixels.
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); wheel += e.deltaY * (e.deltaMode === 1 ? 33 : 1); }, { passive: false });

  // On-screen buttons (hold)
  pad.querySelectorAll('button').forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { keys.add(k); b.classList.add('on'); b.setPointerCapture(e.pointerId); });
    const up = () => { keys.delete(k); b.classList.remove('on'); };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
  });

  const axis = (pos, neg) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0);
  return {
    // Called once per drawn frame. Steering deltas are consumed here and applied in the first step.
    sample() {
      const input = {
        thrust: keys.has('w') ? 1 : 0, reverse: keys.has('s') ? 1 : 0,
        side: axis('d', 'a'),
        turn: axis('ArrowLeft', 'ArrowRight'),
        pitch: (keys.has('r') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('f') || keys.has('ArrowDown') ? 1 : 0),
        cruise: keys.has(' '), boost: keys.has('Shift'),
        steering: dragMode === 'steer',
        resting: dragMode === 'steer' && resting,
        steerYaw, steerPitch,
      };
      steerYaw = steerPitch = 0;
      return input;
    },
    takeLook() { const l = { active: dragMode === 'look', dyaw: lookYaw, dpitch: lookPitch }; lookYaw = lookPitch = 0; return l; },
    takeZoom() { const z = wheel; wheel = 0; return z; },   // wheel pixels since last frame; positive = zoom out
    takeCommands() {
      const c = { reset: wantReset, stop: wantStop, warp: wantWarp, target: wantTarget, pick: wantPick, go: wantGo, orbit: wantOrbit, menu: wantMenu, center: wantCenter, list: wantList };
      wantMenu = null; wantCenter = false; wantList = false;
      wantReset = wantStop = false; wantWarp = 0; wantTarget = []; wantPick = null; wantGo = false; wantOrbit = false;
      return c;
    },
  };
}
