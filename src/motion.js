// Turns a move into a body at a moment in time. A move says where each skate goes and where the body weight is;
// this works out the rest. The skater stays at the origin facing +x and the floor goes past underneath.
// A skate on the floor always points the way it is rolling, because wheels do not slide sideways.
import { V, SKATE, SIDES, both, lerp, smooth, rad, plant, solve } from './skeleton.js';

const DEG = 180 / Math.PI, G = 9.81;
// A looping curve through [time, value, slope?] keys. Without a slope it never overshoots its keys.
export function track(keys, T) {
  const n = keys.length; if (n === 1) return () => keys[0][1];
  const at = i => { const c = Math.floor(i / n), k = keys[i - c * n]; return [k[0] + c * T, k[1], k[2]]; };
  const d = i => { const a = at(i), b = at(i + 1); return (b[1] - a[1]) / (b[0] - a[0]); };
  const m = keys.map((k, i) => { if (k[2] !== undefined) return k[2]; const a = d(i - 1), b = d(i); if (a * b <= 0) return 0;
    const h0 = at(i)[0] - at(i - 1)[0], h1 = at(i + 1)[0] - at(i)[0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); });
  return t => { t = ((t % T) + T) % T; let i = n - 1; while (i >= 0 && keys[i][0] > t) i--;
    const a = at(i), b = at(i + 1), h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    return a[1] * (2 * u3 - 3 * u2 + 1) + m[(i + n) % n] * h * (u3 - 2 * u2 + u) + b[1] * (3 * u2 - 2 * u3) + m[(i + 1) % n] * h * (u3 - u2); };
}
export const later = (f, dt, flip) => ({ ...f, x: t => f.x(t - dt), z: t => (flip ? -1 : 1) * f.z(t - dt), air: (f.air || []).map(([a, b, h]) => [a + dt, b + dt, h]) });

// Distance rolled by time tau, from the speed curve.
export function distance(m, tau) {
  if (!m.sums) { const N = 600, h = m.T / N; m.sums = [0]; for (let i = 0; i < N; i++) m.sums.push(m.sums[i] + h / 6 * (m.v(i * h) + 4 * m.v((i + .5) * h) + m.v((i + 1) * h))); }
  const c = Math.floor(tau / m.T), f = (tau / m.T - c) * 600, i = Math.min(599, Math.floor(f));
  return c * m.sums[600] + lerp(m.sums[i], m.sums[i + 1], f - i);
}
// Where a floor point from time u is, seen from the skater at time tau.
export function seen(m, x, z, u, tau) {
  const s = distance(m, tau) - distance(m, u); if (!m.R) return [x - s, z];
  const a = s / m.R, r = z + m.R; return [x * Math.cos(a) - r * Math.sin(a), x * Math.sin(a) + r * Math.cos(a) - m.R];
}
const window_ = (f, t, T) => { for (const [a, b, h] of f.air || []) { const u = ((t - a) % T + T) % T; if (u < b - a) return { u: u / (b - a), h, a, b }; } return null; };
export const lift = (m, i, t) => { const w = window_(m.feet[i], t, m.T); return w ? w.h * Math.sin(Math.PI * w.u) ** 2 : 0; };
export function rolling(m, i, t) { // speed of the skate over the floor
  const f = m.feet[i], e = 1e-3, v = m.v(t), x = f.x(t), z = f.z(t);
  return [(f.x(t + e) - f.x(t - e)) / (2 * e) + v * (m.R ? 1 + z / m.R : 1), (f.z(t + e) - f.z(t - e)) / (2 * e) - (m.R ? v * x / m.R : 0)];
}
function heading(m, i, t) {
  const f = m.feet[i], own = f.yaw ? f.yaw(t) : 0, free = f.free ? f.free(t) : 0; if (free >= 1) return own;
  const roll = q => { const [vx, vz] = rolling(m, i, q), d = m.back ? -1 : 1, sp = Math.hypot(vx, vz); return lerp(own, Math.atan2(vz * d, vx * d) * DEG, smooth((sp - .05) / .25)); };
  const w = window_(f, t, m.T);
  return lerp(w ? lerp(roll(w.a - 2e-3), roll(w.b + 2e-3), smooth(w.u)) : roll(t), own, free);
}

const PARTS = j => [[j.on(.28).at, .46], [j.head, .08], ...j.el.map(p => [p, .05]), ...j.hip.map((p, i) => [p.clone().lerp(j.kn[i], .5), .10]), ...j.kn.map((p, i) => [p.clone().lerp(j.an[i], .7), .08])];
export const weightAt = j => PARTS(j).reduce((a, [p, w]) => a.addScaledVector(p, w), V());

export function sample(m, tau) {
  const t = ((tau % m.T) + m.T) % m.T, b = m.body, g = (k, d = 0) => b[k] ? b[k](t) : d;
  const feet = SIDES.map((s, i) => { const f = m.feet[i]; return { x: f.x(t), z: f.z(t), lift: lift(m, i, t), yaw: heading(m, i, t), pitch: f.pitch ? f.pitch(t) : 0 }; });
  const kneel = g('kneel'), stand = (f, edge = 0) => { const l = plant(f.x, f.z, f.yaw, f.pitch, edge, f.lift); l.pole.y -= .6 * kneel; return l; }, legs = feet.map(f => stand(f));
  const hands = m.arms(t), pel = V(g('px'), g('h', .87) + (SKATE.h - .158) * (1 - kneel), g('cz')); // the curves were drawn for quad skates, which are lower
  const p = { pel, yaw: g('yaw'), pitch: g('pitch', 15), roll: g('roll'), bend: g('bend', 14), twist: g('twist'), side: g('side'), nod: g('nod', -20), turn: g('turn'), legs,
    arms: both(s => { const a = hands[s < 0 ? 0 : 1]; return { sp: 'c', w: [a[0], a[1], s * a[2]], kind: m.fists ? 'fist' : 'flat', n: m.fists ? [0, 0, -s] : [0, -1, -s * .35], pole: [-1, -.3, s * .7] }; }) };
  // Move the hips until the body weight is where the move wants it: a little back while slowing down.
  let j = solve(p); const dv = (m.v(t + .02) - m.v(t - .02)) / .04, wantX = g('cx', .02) + .09 * dv, wantZ = g('cz');
  for (let n = 0; n < 5; n++) { const c = weightAt(j); if (!b.px) pel.x += wantX - c.x; pel.z += wantZ - c.z;
    // An inline boot holds the ankle stiff, so the skate leans onto its edge as far as the shin does.
    if (SKATE.edges) feet.forEach((f, i) => { const v = j.kn[i].clone().sub(j.an[i]), y = rad(f.yaw); f.edge = Math.max(-28, Math.min(28, Math.atan2(v.z * Math.cos(y) - v.x * Math.sin(y), Math.max(.1, v.y)) * DEG)) * (1 - smooth((f.pitch - 15) / 30)); legs[i] = stand(f, f.edge); });
    j = solve(p); }
  if (b.onKnee && b.onKnee(t) > 0) { const k = b.onKnee(t); // both hands on the front knee
    p.arms = p.arms.map((a, i) => ({ ...a, sp: 'w', w: j.wr[i].clone().lerp(j.kn[0].clone().add(V(-.03, .1, SIDES[i] * .035)), k), n: [0, -1, 0], kind: m.fists && k < .5 ? 'fist' : 'flat', d: k > .5 ? [.8, -.5, -SIDES[i] * .2] : undefined })); j = solve(p); }
  // How the skates share the load. In a curve or a stop the push from the floor is not right under the body weight.
  const e = .1, az = b.cz ? (b.cz(t + e) - 2 * b.cz(t) + b.cz(t - e)) / (e * e) : 0, c = weightAt(j), up = c.y / G, cx = c.x - up * dv, cz = c.z - up * (az - (m.R ? m.v(t) ** 2 / m.R : 0));
  const [L, R] = feet, dx = R.x - L.x, dz = R.z - L.z, u = Math.max(0, Math.min(1, ((cx - L.x) * dx + (cz - L.z) * dz) / (dx * dx + dz * dz || 1)));
  const on = feet.map(f => 1 - smooth(f.lift / .012)), wl = Math.max(1e-4, 1 - u) * on[0], wr = Math.max(1e-4, u) * on[1], knees = j.kn.some(k => k.y < .13);
  return { t, j, feet, c, share: [wl / (wl + wr || 1), wr / (wl + wr || 1)], knees };
}
