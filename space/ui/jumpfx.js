// The jump transition: a canvas over the flight view, drawn from the transition timer alone (a tunnel of streaking stars, a white flash at
// each end, the words "Jumping to S-0942"). Plain DOM; it never touches the sim. An artist's choice; the numbers are VIEW.JUMP.
import { VIEW } from '../core/config.js';

// How far into the transition (0 to 1 over its least length) and how bright the white flash is: a flash at the start fading out, and one
// rising to the end. Pure, so it can be tested. `t`: seconds since the transition began, `minSeconds`: its least length.
export function jumpLook(t, minSeconds, cfg = VIEW.JUMP) {
  const progress = Math.max(0, Math.min(1, t / minSeconds));
  const edge = (x) => Math.max(0, 1 - x / cfg.flashSeconds);   // 1 at the edge, 0 a flash-length away
  const flash = Math.max(edge(t), edge(minSeconds - t));       // past the least length the screen stays white until the new system is ready
  const speed = Math.min(1, t / cfg.rampSeconds);              // the streaks speed up over the first seconds
  return { progress, flash: Math.min(1, flash), speed };
}

export function createJumpFx(parent, doc = document, win = window) {
  const canvas = doc.createElement('canvas');
  canvas.id = 'jumpfx';
  canvas.style.display = 'none';
  parent.appendChild(canvas);
  const rand = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };   // fixed streaks: no random numbers needed
  const streaks = Array.from({ length: VIEW.JUMP.streaks }, (_, i) => ({ a: rand(i + 1) * Math.PI * 2, r: 0.05 + rand(i + 500) * 0.95, z: rand(i + 1000) }));
  return {
    hide() { canvas.style.display = 'none'; },
    // Every frame while jumping: the target's name and the transition timer (null while the ship is still on its way)
    draw(toName, t, minSeconds) {
      canvas.style.display = 'block';
      const w = win.innerWidth, h = win.innerHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const g = canvas.getContext('2d'), look = jumpLook(t, minSeconds);
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, reach = Math.hypot(cx, cy);
      g.lineCap = 'round';
      for (const s of streaks) {
        const z = (s.z + t * (0.3 + 1.7 * look.speed)) % 1, near = z * z, far = Math.max(0, z - 0.06 * look.speed - 0.01) ** 2;
        const c = Math.cos(s.a), n = Math.sin(s.a);
        g.strokeStyle = `rgba(190,220,255,${0.25 + 0.75 * z})`; g.lineWidth = 1 + 2 * z;
        g.beginPath(); g.moveTo(cx + c * s.r * reach * far, cy + n * s.r * reach * far); g.lineTo(cx + c * s.r * reach * near, cy + n * s.r * reach * near); g.stroke();
      }
      g.fillStyle = `rgba(255,255,255,${look.flash})`; g.fillRect(0, 0, w, h);
      g.font = 'bold 28px monospace'; g.textAlign = 'center'; g.fillStyle = `rgba(159,255,238,${1 - look.flash})`;
      g.fillText(`Jumping to ${toName}`, cx, h * 0.2);
    },
  };
}
