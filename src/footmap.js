// The small map in the corner: both skates from above, the tracks behind them, and where the body weight is.
import { seen, lift } from './motion.js';
import { rad, SKATE } from './skeleton.js';
import { TRAIL } from './stage.js';

export function makeMap(canvas) {
  const g = canvas.getContext('2d'); let W = 0, H = 0, colors = {};
  const size = () => { const r = Math.min(devicePixelRatio, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * r; canvas.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); const css = getComputedStyle(canvas), of = c => getComputedStyle(canvas.parentElement.querySelector(c)).color; colors = { L: of('b.l'), R: of('b.r'), ink: css.color, bg: css.backgroundColor }; };
  new ResizeObserver(size).observe(canvas); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', size);
  return (m, s, tau, mirror) => {
    if (!W) return; const k = W / 1.3, f = mirror ? -1 : 1, at = (x, z) => [W / 2 + f * z * k, H * .4 - x * k]; // forwards is up
    if (!colors.L) size(); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    [0, 1].forEach(i => { g.strokeStyle = colors[(i === 0) !== mirror ? 'L' : 'R']; g.lineWidth = 3; g.globalAlpha = .55; g.beginPath(); let pen = false;
      for (let n = 0; n <= 70; n++) { const u = tau - n / 70 * TRAIL; if (lift(m, i, u) > .004) { pen = false; continue; } const p = at(...seen(m, m.feet[i].x(u), m.feet[i].z(u), u, tau)); pen ? g.lineTo(...p) : g.moveTo(...p); pen = true; } g.stroke(); g.globalAlpha = 1; });
    s.feet.forEach((o, i) => { const col = colors[(i === 0) !== mirror ? 'L' : 'R'], [x, y] = at(o.x, o.z), up = o.lift > .01, l = .29 * k, w = SKATE.map * k;
      g.save(); g.translate(x, y); g.rotate(f * rad(o.yaw)); g.beginPath(); g.roundRect(-w / 2, -l * .58, w, l, w / 2); g.fillStyle = colors.bg; g.fill();
      g.globalAlpha = up ? 0 : .15 + .85 * Math.min(1, s.knees ? .5 : s.share[i]); g.fillStyle = col; g.fill(); g.globalAlpha = 1; g.lineWidth = 2; g.strokeStyle = col; g.setLineDash(up ? [3, 4] : []); g.stroke(); g.restore(); });
    const [x, y] = at(s.c.x, s.c.z); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = colors.ink; g.fill(); g.lineWidth = 2; g.strokeStyle = colors.bg; g.stroke();
  };
}
