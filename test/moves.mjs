// Runs every move through its whole loop and checks it is skating a body could do: legs reach the skates, nothing
// sinks into the floor or jumps, knees bend forwards, skates do not pass through each other, wheels on the floor
// roll the way they point, and the body stays balanced over the skates while moving.
import { MOVES, byId } from '../src/moves.js';
import { sample, rolling, lift } from '../src/motion.js';
import { V, SKATE, angle, rad } from '../src/skeleton.js';
let bad = 0; const N = 240;
// Skates that are meant to scrape: braking, or spinning on the spot.
const scrape = { plow: [[3.25, 6.4]], 't-stop': [[3.4, 6.2]], turn: [[1.9, 3], [5.9, 7]] };
for (const m of MOVES) {
  const errs = new Map(), err = (k, v, t) => { if (!errs.has(k) || errs.get(k)[0] < v) errs.set(k, [v, t]); };
  const S = [...Array(N + 1)].map((_, n) => sample(m, n / N * m.T)), h = m.T / N; let slip = 0, tip = 0, tipAt = 0, knee = [180, 0], last;
  S.forEach((s, n) => {
    const t = n * h, { j } = s;
    if (j.miss > .004) err('out of reach (cm)', j.miss * 100, t);
    const low = (name, p, r) => { if (p.y < r) err(`${name} in the floor (cm)`, (r - p.y) * 100, t); };
    low('hips', j.root, .16); for (const i of [0, 1]) { low('knee', j.kn[i], .055); low('hand', j.wr[i], .06); low('ankle', j.an[i], .12); if (j.wr[i].distanceTo(j.head) < .12) err('hand in the head', 1, t);
      const f = V(1).applyQuaternion(j.foot[i].q).setY(0), mid = j.hip[i].clone().lerp(j.an[i], .5), a = angle(j.hip[i], j.kn[i], j.an[i]); knee = [Math.min(knee[0], a), Math.max(knee[1], a)];
      if (a < 172 && j.kn[i].clone().sub(mid).setY(0).dot(f) < -.05) err('knee bends backwards', 1, t);
      const [vx, vz] = rolling(m, i, t), y = rad(s.feet[i].yaw), side = Math.abs(-vx * Math.sin(y) + vz * Math.cos(y)), brake = (scrape[m.id] || []).some(([a, b]) => t >= a && t <= b);
      if (lift(m, i, t) === 0 && !brake) { slip = Math.max(slip, side); if (side > .1) err('slides sideways (m/s)', side, t); } }
    // Skates as capsules, heel to toe.
    const pts = i => [-.06, -.02, .02, .06, .1, .15].map(x => V(x, -.08, 0).applyQuaternion(j.foot[i].q).add(j.an[i]));
    for (const a of pts(0)) for (const b of pts(1)) { const d = a.distanceTo(b); if (d < .092) err('skates overlap (cm)', (.092 - d) * 100, t); }
    for (let a = 0; a <= 8; a++) for (let b = 0; b <= 8; b++) { const d = j.kn[0].clone().lerp(j.an[0], a / 8).distanceTo(j.kn[1].clone().lerp(j.an[1], b / 8)); if (d < .085) err('shins overlap (cm)', (.085 - d) * 100, t); }
    const p = [j.head, j.root, ...j.el, ...j.wr, ...j.kn, ...j.an]; if (last) p.forEach((q, i) => { const d = q.distanceTo(last[i]) / h; if (d > 3.2) err(`joint ${i} too fast (m/s)`, d, t); }); last = p;
    // Balance: where the push from the floor has to be, against where the skates are.
    if (!s.knees) { const w = 6, at = k => S[((n + k) % N + N) % N].c, a = at(w).clone().add(at(-w)).addScaledVector(at(0), -2).divideScalar((w * h) ** 2), dv = (m.v(t + .02) - m.v(t - .02)) / .04;
      a.x += dv; if (m.R) a.z -= m.v(t) ** 2 / m.R;
      const z = V(s.c.x - a.x * s.c.y / 9.81, 0, s.c.z - a.z * s.c.y / 9.81), g = [0, 1].filter(i => s.feet[i].lift < .012); let d = 9;
      const ends = g.flatMap(i => [SKATE.back, SKATE.front].map(x => V(x, 0, 0).applyQuaternion(j.foot[i].q).add(j.an[i]).setY(0)));
      for (const p of ends) for (const q of ends) for (let k = 0; k <= 10; k++) d = Math.min(d, p.clone().lerp(q, k / 10).distanceTo(z));
      if (g.length && d > tip) { tip = d; tipAt = t; } if (g.length && d > .12) err('off balance (cm)', d * 100, t); }
  });
  let e = 0; const A = S[0], B = S[N]; [['head', A.j.head, B.j.head], ['ankle', A.j.an[0], B.j.an[0]], ['wrist', A.j.wr[1], B.j.wr[1]]].forEach(([k, a, b]) => { e = Math.max(e, a.distanceTo(b)); }); if (e > .01) err('loop does not join (cm)', e * 100, 0);
  if (m.say.some(([t], i) => i && t <= m.say[i - 1][0]) || m.say[0][0] !== 0) err('steps out of order', 1, 0);
  for (const l of [m.next, m.easier, m.harder]) if (l && !byId[l]) err('bad link ' + l, 1, 0);
  console.log(`${errs.size ? 'FAIL' : 'ok  '} ${m.id.padEnd(13)} knee ${knee.join('-').padEnd(8)} slip ${slip.toFixed(2)} m/s  tip ${(tip * 100).toFixed(0)} cm @${tipAt.toFixed(2)}  ${[...errs].map(([k, [v, t]]) => `${k} ${v.toFixed(1)} @${t.toFixed(2)}`).join('; ')}`); bad += errs.size;
}
console.log(bad ? `${bad} problems` : 'All good'); process.exit(bad ? 1 : 0);
