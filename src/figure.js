// Draws the body solved by skeleton.js: a soft skin over the spine, tapered limbs, hands, inline or quad skates and pads.
// The left skate is always orange and the right one blue, to match the tracks on the floor and the foot map.
import * as THREE from 'three';
import { V, SIDES, SKATE } from './skeleton.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, side: THREE.DoubleSide, ...o });
export const M = { skin: mat(0xb9764f), shirt: mat(0xffd23f), shorts: mat(0x22304a), hair: mat(0x2a201d), lip: mat(0x8f4a3c), white: mat(0xffffff), sock: mat(0xf4f1ea), pad: mat(0x232a36, { roughness: .6 }), cap: mat(0x3d4759, { roughness: .45 }),
  helmet: mat(0xf4f1ea, { roughness: .4 }), metal: mat(0xb9bfca, { roughness: .35, metalness: .5 }), wheel: mat(0xfff3d6, { roughness: .5 }), L: mat(0xe2521d, { roughness: .6 }), R: mat(0x2456d8, { roughness: .6 }) };
const UP = V(0, 1, 0), tmp = V();

export const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const sphere = new THREE.SphereGeometry(1, 28, 20);
const ball = (m, p, r, parent) => { const o = mesh(sphere, m, parent); o.position.set(...p); o.scale.set(...(Array.isArray(r) ? r : [r, r, r])); return o; };
const limb = (radii, m, parent) => {
  const c = new THREE.CatmullRomCurve3(radii.map((r, i) => V(r, i / (radii.length - 1), 0)));
  return mesh(new THREE.LatheGeometry(c.getPoints(24).map(p => new THREE.Vector2(p.x, p.y)), 24), m, parent);
};
export const span = (o, a, b) => { tmp.subVectors(b, a); const l = tmp.length() || 1e-6; o.position.copy(a); o.scale.y = l; o.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); };
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));

// Skin that follows the spine. Sections: [distance up the spine, forward offset, half width, half depth]
function skin(secs, m, parent) {
  const cs = [0, 1, 2, 3].map(k => new THREE.CatmullRomCurve3(secs.map((s, i) => V(s[k], i, 0)))), N = 34, R = 32;
  const rows = [...Array(N + 1)].map((_, i) => cs.map(c => c.getPoint(i / N).x)), pos = new Float32Array((N + 1) * R * 3), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; idx.push(a, a + R, b, b, a + R, b + R); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const o = mesh(g, m, parent); o.frustumCulled = false; const v = V();
  o.follow = (on, breath) => {
    let n = 0;
    for (const [s, off, w, d] of rows) { const f = on(s), puff = 1 + .035 * breath * Math.exp(-(((s - .36) / .14) ** 2));
      for (let j = 0; j < R; j++) { const a = j / R * Math.PI * 2; v.set(off + Math.cos(a) * d * puff, 0, Math.sin(a) * w * puff).applyQuaternion(f.q).add(f.at); pos[n++] = v.x; pos[n++] = v.y; pos[n++] = v.z; } }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return o;
}

// Hands are modelled pointing along +x with the palm facing -y and the wrist at the origin.
const flatHand = s => { const g = new THREE.Group();
  ball(M.skin, [.052, -.045, 0], [.06, .022, .043], g); ball(M.skin, [.006, -.026, 0], [.034, .034, .03], g);
  for (const [z, l, a] of [[-.034, .072, -.16], [-.012, .086, -.05], [.012, .08, .06], [.033, .062, .18]])
    span(limb([.0105, .0115, .0105, .009, .001], M.skin, g), V(.09, -.052, s * z), V(.09 + l * Math.cos(a), -.058, s * (z + l * Math.sin(a))));
  span(limb([.014, .014, .012, .001], M.skin, g), V(.032, -.048, -s * .024), V(.088, -.057, -s * .078)); return g; };
const fist = s => { const g = new THREE.Group();
  ball(M.skin, [.012, -.002, 0], [.034, .028, .029], g); ball(M.skin, [.058, .004, 0], [.042, .027, .042], g);
  for (const z of [-.031, -.0105, .0105, .031]) { const k = limb([.012, .0125, .012, .011], M.skin, g); span(k, V(.088, .002, z), V(.082, -.034, z)); ball(M.skin, [.087, .003, z], .0132, g); ball(M.skin, [.079, -.036, z], .012, g); span(limb([.011, .0115, .011], M.skin, g), V(.079, -.036, z), V(.05, -.036, z)); }
  span(limb([.013, .0135, .011], M.skin, g), V(.03, -.02, -s * .035), V(.066, -.044, -s * .02)); return g; };

// Skates have the ankle at the origin and the toe along +x.
function quadSkate(boot, parent) {
  const g = new THREE.Group(), cyl = (r, h, m, x, y, z, along = 'z') => { const o = mesh(new THREE.CylinderGeometry(r, r, h, 20), m, g); o.position.set(x, y, z); if (along === 'z') o.rotation.x = Math.PI / 2; if (along === 'x') o.rotation.z = Math.PI / 2; return o; };
  parent.add(g); const paint = [ball(boot, [-.012, -.03, 0], [.052, .048, .041], g), ball(boot, [.05, -.043, 0], [.092, .038, .043], g), ball(boot, [0, 0, 0], [.047, .05, .043], g), ball(boot, [.105, -.05, 0], [.045, .028, .04], g)];
  const plate = mesh(new THREE.BoxGeometry(.2, .012, .066), M.pad, g); plate.position.set(.038, -.082, 0); ball(M.pad, [-.045, -.08, 0], [.026, .014, .036], g); ball(M.pad, [.125, -.08, 0], [.03, .012, .038], g);
  for (const x of [SKATE.back, SKATE.front]) { const y = -SKATE.h + .031; cyl(.008, .1, M.metal, x, y, 0); const t = mesh(new THREE.BoxGeometry(.026, .04, .03), M.metal, g); t.position.set(x, -.105, 0);
    for (const z of SIDES) { cyl(.031, .032, M.wheel, x, y, z * .041); cyl(.013, .034, M.pad, x, y, z * .041); } }
  const stem = cyl(.008, .05, M.metal, .148, -.1, 0, ''); stem.rotation.z = .6; const stop = cyl(.021, .026, M.pad, .163, -.118, 0, ''); stop.rotation.z = .6;
  for (const x of [.03, .055, .08]) { const l = cyl(.0045, .05, M.white, x, -.004 - (x - .03) * .42, 0); l.scale.y = 1 - (x - .03) * 2; }
  return { g, paint };
}

function inlineSkate(boot, parent) {
  const g = new THREE.Group(), H = .175, R = .038; parent.add(g);
  const box = (m, w, h, d, x, y, z = 0, tilt = 0, to = g) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, to); o.position.set(x, y, z); o.rotation.z = tilt; return o; };
  const paint = [ball(boot, [-.012, -.035, 0], [.056, .052, .044], g), ball(boot, [.05, -.048, 0], [.096, .04, .046], g), ball(boot, [0, 0, 0], [.051, .055, .047], g), ball(boot, [.108, -.053, 0], [.047, .031, .043], g)];
  ball(M.pad, [.045, -.078, 0], [.112, .014, .043], g);                                   // sole
  for (const z of SIDES) box(M.metal, .215, .03, .004, .03, -.112, z * .0155);              // the two sides of the frame
  box(M.metal, .05, .014, .05, -.03, -.092); box(M.metal, .05, .014, .05, .092, -.092);
  const tread = [...Array(13)].map((_, i) => { const a = -Math.PI / 2 + i / 12 * Math.PI; return new THREE.Vector2(R - .012 + .012 * Math.cos(a), .012 * Math.sin(a)); });
  const tyre = new THREE.LatheGeometry([new THREE.Vector2(.001, -.011), ...tread, new THREE.Vector2(.001, .011)], 32);
  for (const x of [-.082, -.0073, .0673, .142]) { mesh(tyre, M.wheel, g).rotation.x = Math.PI / 2; g.children.at(-1).position.set(x, R - H, 0);
    const hub = mesh(new THREE.CylinderGeometry(.013, .013, .036, 18), M.pad, g); hub.rotation.x = Math.PI / 2; hub.position.set(x, R - H, 0); }
  for (const [x, y, a] of [[.058, -.018, -.42], [.03, .012, -.5]]) box(M.white, .016, .012, .092, x, y, 0, a); // straps
  const brake = new THREE.Group(); g.add(brake); box(M.metal, .085, .014, .03, -.137, -.112, 0, .12, brake); box(M.pad, .044, .036, .034, -.165, -.134, 0, -.25, brake);
  return { g, paint, brake };
}

export function makeFigure(root) {
  const g = new THREE.Group(); root.add(g);
  const pelvis = skin([[-.1, 0, .05, .035], [-.075, -.004, .13, .075], [-.02, -.012, .167, .108], [.05, -.014, .17, .112], [.12, -.004, .154, .1], [.17, -.001, .145, .093]], M.shorts, g);
  const shirt = skin([[.125, -.002, .157, .103], [.2, 0, .146, .095], [.3, .002, .155, .105], [.4, .003, .175, .117], [.47, -.004, .184, .112], [.53, -.012, .166, .094], [.575, -.017, .09, .066], [.602, -.02, .063, .058]], M.shirt, g);
  const neck = skin([[.55, -.017, .058, .056], [.61, -.016, .054, .054], [.68, -.008, .054, .058]], M.skin, g);

  const head = new THREE.Group(); g.add(head); // face along +x
  ball(M.skin, [0, 0, 0], [.098, .118, .078], head); ball(M.skin, [.046, -.052, 0], [.046, .056, .046], head);
  ball(M.hair, [-.02, -.012, 0], [.09, .1, .083], head); ball(M.skin, [.1, -.014, 0], [.02, .023, .013], head); ball(M.lip, [.0905, -.066, 0], [.005, .0055, .025], head);
  for (const s of SIDES) { ball(M.skin, [-.004, -.012, s * .08], [.018, .03, .01], head); ball(M.white, [.0795, .016, s * .031], [.012, .009, .014], head); ball(M.hair, [.0885, .016, s * .031], .006, head); ball(M.hair, [.083, .037, s * .032], [.008, .0045, .019], head); }

  { const shell = new THREE.Group(); head.add(shell); shell.position.set(-.012, .034, 0); shell.rotation.z = .1;
    const dome = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * .5), M.helmet, shell); dome.scale.set(.122, .112, .104);
    const rim = mesh(new THREE.TorusGeometry(1, .06, 10, 40), M.pad, shell); rim.rotation.x = Math.PI / 2; rim.scale.set(.119, .101, .14);
    for (const s of SIDES) span(limb([.0055, .0055, .0055], M.pad, head), V(.03, -.112, s * .02), V(-.005, .03, s * .088)); }

  const arms = SIDES.map(s => ({ upper: limb([.041, .046, .051, .05, .047], M.skin, g), sleeve: limb([.058, .06, .062, .062], M.shirt, g), cap: ball(M.shirt, [0, 0, 0], .068, g),
    fore: limb([.027, .031, .041, .045, .04], M.skin, g), elbow: ball(M.skin, [0, 0, 0], .0405, g), flat: flatHand(s), fist: fist(s),
    guard: limb([.036, .04, .043, .044], M.pad, g), pad: ball(M.pad, [0, 0, 0], 1, g), cup: ball(M.cap, [0, 0, 0], 1, g) }));
  arms.forEach(a => g.add(a.flat, a.fist));
  const legs = SIDES.map(s => ({ inline: inlineSkate(s < 0 ? M.L : M.R, g), quad: quadSkate(s < 0 ? M.L : M.R, g), thigh: limb([.05, .056, .073, .085, .088], M.skin, g), shin: limb([.034, .038, .056, .06, .051], M.skin, g), knee: ball(M.skin, [0, 0, 0], .053, g),
    cuff: limb([.044, .048, .052, .054], s < 0 ? M.L : M.R, g), sock: limb([.05, .054, .058, .057], M.sock, g), leg: limb([.088, .091, .096, .097], M.shorts, g), hip: ball(M.shorts, [0, 0, 0], .096, g), pad: ball(M.pad, [0, 0, 0], 1, g), cup: ball(M.cap, [0, 0, 0], 1, g) }));
  // A pad on a bent joint: it sits on the outside of the bend and lies along the limb.
  const wear = (l, a, m, b, fallback, r) => { const out = m.clone().sub(a.clone().lerp(b, .5)), up = a.clone().sub(b).normalize(); if (out.length() < .03) out.copy(fallback); out.addScaledVector(up, -out.dot(up)).normalize();
    const q = basis(out, up, out.clone().cross(up)); for (const [o, k, w] of [[l.pad, .012, [r, r * 1.5, r * 1.06]], [l.cup, r * .62, [r * .55, r * 1.02, r * .74]]]) { o.position.copy(m).addScaledVector(out, k); o.scale.set(...w); o.quaternion.copy(q); } };

  return { group: g, set(j) {
    for (const p of [pelvis, shirt, neck]) p.follow(j.on, j.breath);
    head.position.copy(j.head); head.quaternion.copy(j.qH);
    arms.forEach((a, i) => {
      const { d, n, kind } = j.hand[i], S = j.sh[i], E = j.el[i], W = j.wr[i];
      span(a.upper, E, S); span(a.fore, W, E); a.elbow.position.copy(E); a.cap.position.copy(S).lerp(j.on(.47).at, .07); span(a.sleeve, E.clone().lerp(S, .42), S);
      const x = d.clone().normalize(), y = n.clone().negate(); y.addScaledVector(x, -y.dot(x)).normalize(); const z = x.clone().cross(y);
      a.flat.visible = kind === 'flat'; a.fist.visible = !a.flat.visible;
      for (const h of [a.flat, a.fist]) { h.position.copy(W); h.quaternion.copy(basis(x, y, z)); }
      span(a.guard, W.clone().lerp(E, .02), W.clone().lerp(E, .5)); wear(a, S, E, W, V(-1), .036);
    });
    legs.forEach((l, i) => {
      const H = j.hip[i], K = j.kn[i], A = j.an[i];
      span(l.thigh, K, H); span(l.shin, A, K); l.knee.position.copy(K); l.hip.position.copy(H); span(l.leg, K.clone().lerp(H, .42), H);
      const top = SKATE.edges ? .4 : .3; span(l.cuff, A, A.clone().lerp(K, top)); span(l.sock, A.clone().lerp(K, top - .03), A.clone().lerp(K, top + .14)); wear(l, H, K, A, V(1).applyQuaternion(j.foot[i].q), .06);
      for (const k of [l.inline, l.quad]) { k.g.position.copy(A); k.g.quaternion.copy(j.foot[i].q); }
    });
  },
  // Seen in a mirror the left leg becomes the right one, so the colours, and the heel brake, swap to stay true.
  mirror(on) { legs.forEach((l, i) => { const left = (i === 0) !== on; for (const o of [...l.inline.paint, ...l.quad.paint, l.cuff]) o.material = left ? M.L : M.R; l.inline.brake.visible = !left; l.inline.g.visible = SKATE.edges; l.quad.g.visible = !SKATE.edges; }); }
};
}
