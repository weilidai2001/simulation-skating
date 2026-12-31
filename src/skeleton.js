// The body as joints and bones, with no drawing. A pose says where the hips, hands and feet go;
// solve() works out every joint. Metres. The figure faces +x, its head is up +y, its right hand is +z.
// Every angle to the side (yaw, twist, turn, roll) is in degrees and positive to the right.
import { Vector3, Quaternion, Matrix4 } from 'three';

export const B = { thigh: .42, shin: .42, upper: .29, fore: .265, hipZ: .09, shY: .5, shZ: .175, headY: .755, ankle: .08, wrist: .07 };
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const SIDES = [-1, 1]; // left, right
export const both = f => SIDES.map(f);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const rad = d => d * Math.PI / 180;
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const vec = a => a.isVector3 ? a.clone() : V(...a);
const turn = (axis, d) => new Quaternion().setFromAxisAngle(axis, rad(d));
// Orientation from an "up" direction and a rough "front" direction.
export const frame = (up, front) => {
  const y = vec(up).normalize(), x = vec(front); x.addScaledVector(y, -x.dot(y)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
};

// Two bones from S towards T; the middle joint swings towards the pole.
const bend = (S, T, a, b, pole) => {
  const d = T.clone().sub(S), want = d.length(), L = Math.min(want, a + b - 1e-4); d.normalize();
  const along = (a * a - b * b + L * L) / (2 * L), r = Math.sqrt(Math.max(0, a * a - along * along));
  const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { mid: S.clone().addScaledVector(d, along).addScaledVector(p, r), end: S.clone().addScaledVector(d, L), miss: Math.max(0, want - L) };
};

export function solve(p) {
  const qP = turn(Y, -(p.yaw || 0)).multiply(turn(X, p.roll || 0)).multiply(turn(Z, -(p.pitch || 0)));
  const qC = qP.clone().multiply(turn(Y, -(p.twist || 0))).multiply(turn(Z, -(p.bend || 0))).multiply(turn(X, p.side || 0));
  const qH = qC.clone().multiply(turn(Z, -(p.nod || 0))).multiply(turn(Y, -(p.turn || 0)));
  const root = vec(p.pel);
  // Spine: hips to neck, curling gradually from hip angle to chest angle.
  const N = 40, S0 = -.12, S1 = .72, step = (S1 - S0) / N, spine = [];
  const qAt = s => qP.clone().slerp(qC, smooth((s - .02) / .36));
  { let at = root.clone().addScaledVector(Y.clone().applyQuaternion(qP), S0);
    for (let i = 0; i <= N; i++) { const s = S0 + i * step; spine.push({ s, at: at.clone(), q: qAt(s) }); at.addScaledVector(Y.clone().applyQuaternion(qAt(s + step / 2)), step); } }
  const on = s => { const f = (s - S0) / step, i = Math.max(0, Math.min(N - 1, Math.floor(f))), a = spine[i], b = spine[i + 1];
    return { at: a.at.clone().lerp(b.at, f - i), q: a.q.clone().slerp(b.q, f - i) }; };
  const chest = on(B.shY).at.sub(V(0, B.shY, 0).applyQuaternion(qC)); // where chest-local 0,0,0 would be
  const fromChest = v => vec(v).applyQuaternion(qC).add(chest);
  const neck = on(.6).at, head = neck.clone().add(V(.012, B.headY - .6, 0).applyQuaternion(qH));
  const j = { root, qP, qC, qH, on, neck, head, fromChest, sh: [], el: [], wr: [], hand: [], hip: [], kn: [], an: [], foot: [], miss: 0, breath: p.breath || 0 };

  SIDES.forEach((s, i) => {
    const a = p.arms[i], S = fromChest([0, B.shY, s * B.shZ]), loc = a.sp === 'c';
    let E, W;
    if (a.w) { const r = bend(S, loc ? fromChest(a.w) : vec(a.w), B.upper, B.fore, vec(a.pole || [-1, -.3, s * .5]).applyQuaternion(qC)); E = r.mid; W = r.end; j.miss = Math.max(j.miss, r.miss); }
    else { const dir = v => { const d = vec(v).normalize(); return loc ? d.applyQuaternion(qC) : d; };
      E = S.clone().addScaledVector(dir(a.u), B.upper); W = E.clone().addScaledVector(dir(a.f), B.fore); }
    const d = a.d ? vec(a.d) : W.clone().sub(E).normalize(), n = vec(a.n || [0, 0, -s]);
    if (loc) { if (a.d) d.applyQuaternion(qC); n.applyQuaternion(qC); }
    j.sh.push(S); j.el.push(E); j.wr.push(W); j.hand.push({ kind: a.kind || 'fist', d, n });

    const l = p.legs[i], H = V(0, 0, s * B.hipZ).applyQuaternion(qP).add(root);
    let K, A;
    if (l.a) { const r = bend(H, vec(l.a), B.thigh, B.shin, vec(l.pole || [1, 0, s * .15]).applyQuaternion(l.sp === 'w' ? new Quaternion() : qP)); K = r.mid; A = r.end; j.miss = Math.max(j.miss, r.miss); }
    else { K = H.clone().addScaledVector(vec(l.u).normalize(), B.thigh); A = K.clone().addScaledVector(vec(l.f || l.u).normalize(), B.shin); }
    j.hip.push(H); j.kn.push(K); j.an.push(A);
    j.foot.push({ q: l.q });
  });
  return j;
}

// Skates. The skate's own origin is the ankle; these are the parts that can touch the floor.
// h is how high the ankle is, front and back are the outer axles, r the wheel size. The brake is on the right skate only.
const KIND = {
  inline: { h: .175, mid: .03, front: .142, back: -.082, r: .038, track: .016, map: .075, wheels: [-.082, -.0073, .0673, .142], brake: [-.172, -.153], edges: true },
  quad: { h: .158, mid: .03, front: .1, back: -.04, r: .031, track: .02, map: .1, wheels: [-.04, .1], stop: [.172, -.128], edges: false } };
export const SKATE = {};
export const wear = kind => { for (const k in SKATE) delete SKATE[k]; Object.assign(SKATE, KIND[kind], { kind }); };
wear('inline');
// Inline wheels are rounded, so they roll over their tread when the skate leans; quad wheels stay flat.
const TREAD = .012;
export const lowest = q => { const at = (a, b) => V(a, b, 0).applyQuaternion(q).y; if (!SKATE.edges) return Math.min(at(SKATE.front, -SKATE.h), at(SKATE.back, -SKATE.h), at(...SKATE.stop));
  const reach = (SKATE.r - TREAD) * Math.sqrt(1 - V(0, 0, 1).applyQuaternion(q).y ** 2) + TREAD; return Math.min(at(SKATE.front, SKATE.r - SKATE.h) - reach, at(SKATE.back, SKATE.r - SKATE.h) - reach, at(...SKATE.brake)); };
// Where the ankle is, and how the skate is turned, for a skate whose middle is over (x, z). pitch is toe down.
export function plant(x, z, yaw = 0, pitch = 0, edge = 0, lift = 0) {
  const q = turn(Y, -yaw).multiply(turn(X, edge)).multiply(turn(Z, -pitch));
  const low = lowest(q);
  const a = V(-SKATE.mid, SKATE.h, 0).applyQuaternion(q); a.x += x; a.z += z; a.y = lift - low;
  return { a, q, sp: 'w', pole: V(1, 0, 0).applyQuaternion(turn(Y, -yaw)) };
}
export const angle = (a, b, c) => Math.round(a.clone().sub(b).angleTo(c.clone().sub(b)) * 180 / Math.PI);
