// The 3D view: the rink floor that rolls past, the tracks the skates leave, cones, camera, lights and guide lines.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeFigure, mesh, span } from './figure.js';
import { V, SKATE, smooth, rad } from './skeleton.js';
import { distance, seen, lift } from './motion.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches, dark = matchMedia('(prefers-color-scheme: dark)');
export const VIEWS = { best: 'Best view', side: 'Side', front: 'Front', behind: 'Behind', above: 'Above', feet: 'Feet' };
export const TRAIL = 2.6; // seconds of track left on the floor
const TILE = 2;

function floorPicture(base, line) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.fillStyle = line;
  for (const p of [0, 256]) { g.fillRect(p, 0, 5, 512); g.fillRect(0, p, 512, 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function makeStage(el, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .05, 80), controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 1; controls.maxDistance = 11; controls.maxPolarAngle = Math.PI / 2 - .02;
  scene.fog = new THREE.Fog(0xffffff, 7, 19);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9db8b0, 2.1));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .012; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.2, bottom: -2, near: .5, far: 9 }); sun.position.set(1.2, 4.4, 2.4); sun.target.position.set(0, .4, 0); scene.add(sun, sun.target);

  const root = new THREE.Group(), slide = new THREE.Group(), cones = new THREE.Group(); scene.add(root); root.add(slide, cones);
  const floorMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), floorMat); floor.position.y = -.004; slide.add(floor);
  const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 60 / TILE, uv.getY(i) * 60 / TILE);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: .26 })); shade.rotation.x = -Math.PI / 2; shade.position.y = -.002; shade.receiveShadow = true; scene.add(shade);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.02, 96).rotateX(-Math.PI / 2), ringMat); root.add(ring);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: .7 }), band = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7 });
  for (let i = 0; i < 8; i++) { const c = new THREE.Group(); cones.add(c); mesh(new THREE.CylinderGeometry(.014, .06, .22, 24), coneMat, c).position.y = .12; mesh(new THREE.CylinderGeometry(.034, .046, .055, 24), band, c).position.y = .13; mesh(new THREE.BoxGeometry(.15, .015, .15), coneMat, c).position.y = .008; }

  const paint = () => { const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim().split(',').map(s => s.trim())[dark.matches ? 1 : 0];
    scene.background = new THREE.Color(v('--sky')); scene.fog.color.set(v('--sky')); floorMat.map?.dispose(); floorMat.map = floorPicture(v('--floor'), v('--line')); floorMat.needsUpdate = true; ringMat.color.set(v('--line')); };
  paint(); dark.addEventListener('change', paint);
  const fig = makeFigure(root);

  // A ribbon on the floor behind each skate, made of short pieces so it can break where the skate was lifted.
  const SEG = 130, ribbons = [0xe2521d, 0x2456d8].map(color => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 12), 3));
    const idx = []; for (let i = 0; i < SEG; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); o.frustumCulled = false; o.position.y = .001; root.add(o); return o; });

  const ink = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: .95, fog: false }), guides = new THREE.Group(); root.add(guides);
  const over = g => { const o = new THREE.Mesh(g, ink); o.renderOrder = 9; guides.add(o); return o; };
  const rods = [0, 1].map(() => over(new THREE.CylinderGeometry(.005, .005, 1, 10).translate(0, .5, 0))), dots = [0, 1].map(() => over(new THREE.SphereGeometry(.024, 18, 14))), foots = [0, 1].map(() => over(new THREE.CylinderGeometry(.03, .03, .003, 24)));
  const tags = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'tag'; d.hidden = true; el.append(d); return d; });
  const NAMES = { weight: 'Body weight', knee: 'Knee over toes' };
  let show = true, rolls = true, mv = null, mirror = false, view = 'best', fly = null, W = 1, H = 1, anchors = [], onOrbit = () => {};
  const MID = V(0, .86, 0), LOW = V(-.05, .2, 0);

  const spot = v => { // where the camera sits for a view, fitted to the shape of the window
    const [az, el] = v === 'best' ? mv.view : { side: [0, 5], front: [90, 8], behind: [-90, 12], above: [90, 86], feet: [52, 20] }[v], low = v === 'feet';
    const room = H / (H - Math.min(150, H * .32)), t = Math.tan(rad(15)), d = low ? Math.max(.42 / t, .62 / t / camera.aspect) * 1.1 : Math.max(.95 * room / t, .72 / t / camera.aspect) * 1.03, a = rad(az), e = rad(el), at = low ? LOW : MID;
    return { at, to: at.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)) };
  };
  const go = (v, now) => { view = v; const { at, to } = spot(v);
    if (now || still) { camera.position.copy(to); controls.target.copy(at); fly = null; } else fly = { p: camera.position.clone(), t: controls.target.clone(), to, tt: at, u: 0 }; };
  controls.addEventListener('start', () => { fly = null; view = ''; onOrbit(); });
  const size = () => { W = el.clientWidth; H = el.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); camera.aspect = W / H; camera.setViewOffset(W, H, 0, -Math.min(40, H * .07), W, H); if (view && mv) go(view, true); };
  new ResizeObserver(size).observe(el);

  function tracks(tau) {
    ribbons.forEach((o, i) => { const f = mv.feet[mirror ? 1 - i : i], k = mirror ? 1 - i : i, a = o.geometry.attributes.position, w = SKATE.track; let n = 0, prev = null;
      for (let s = 0; s <= SEG; s++) { const u = tau - s / SEG * TRAIL, up = lift(mv, k, u) > .004; let p = null;
        if (!up) { const [x, z] = seen(mv, f.x(u), f.z(u), u, tau); p = [x, z]; }
        if (s && n < SEG) { let q = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; if (p && prev) { const dx = p[0] - prev[0], dz = p[1] - prev[1], l = Math.hypot(dx, dz); if (l > 1e-5) { const thin = 1 - .75 * s / SEG, nx = -dz / l * w * thin, nz = dx / l * w * thin; q = [prev[0] + nx, 0, prev[1] + nz, prev[0] - nx, 0, prev[1] - nz, p[0] + nx, 0, p[1] + nz, p[0] - nx, 0, p[1] - nz]; } } a.array.set(q, n * 12); n++; }
        prev = p; }
      a.needsUpdate = true; });
  }

  return {
    canvas, controls, camera, get view() { return view; }, set onOrbit(f) { onOrbit = f; },
    guides(on) { show = on; guides.visible = on; for (const r of ribbons) r.visible = on && rolls; }, go,
    nudge(a) { fly = null; view = ''; onOrbit(); camera.position.sub(controls.target).applyAxisAngle(V(0, 1, 0), a).add(controls.target); },
    load(m, flip = false, now = false) { mv = m; mirror = flip; rolls = Math.abs(distance(m, m.T)) > .01; for (const r of ribbons) r.visible = show && rolls; root.scale.z = flip ? -1 : 1; fig.mirror(flip); cones.visible = !!m.cones; ring.visible = !!m.R; if (m.R) { ring.scale.set(m.R, 1, m.R); ring.position.set(0, 0, -m.R); }
      for (const t of tags) t.hidden = true; if (W > 1) go('best', now); },
    pose(s, tau) {
      const { j, c, feet } = s; fig.set(j); const X = distance(mv, tau);
      if (mv.R) { const a = X / mv.R; slide.position.set(0, 0, -mv.R); slide.rotation.y = -a; } else { slide.rotation.y = 0; slide.position.set(-(((X % TILE) + TILE) % TILE), 0, 0); }
      if (mv.cones) { const D = distance(mv, mv.T) / 2; cones.children.forEach((o, i) => { o.position.x = D * (i - 2.5) - ((X % D) + D) % D; }); }
      tracks(tau); anchors = [];
      [0, 1].forEach(i => { const g = mv.guides[i], on = !!g; rods[i].visible = dots[i].visible = foots[i].visible = on; if (!on) return;
        // The knee line is on the leg that carries the weight, or the one nearer the camera.
        const leg = s.share[0] > .6 ? 0 : 1, p = g === 'weight' ? c.clone() : j.kn[leg].clone(), y = g === 'weight' ? 0 : feet[leg].lift + .07, b = V(p.x, y, p.z);
        dots[i].position.copy(p); foots[i].position.copy(b); foots[i].position.y += .004; span(rods[i], b, p); anchors[i] = p; });
    },
    render(dt) {
      if (fly) { fly.u = Math.min(1, fly.u + Math.min(.35, dt) / .7); const e = smooth(fly.u), S = THREE.Spherical, a = new S().setFromVector3(fly.p.clone().sub(fly.t)), b = new S().setFromVector3(fly.to.clone().sub(fly.tt));
        let th = b.theta - a.theta; th -= Math.round(th / (2 * Math.PI)) * 2 * Math.PI; controls.target.lerpVectors(fly.t, fly.tt, e);
        camera.position.setFromSpherical(new S(a.radius + (b.radius - a.radius) * e, Math.max(.001, a.phi + (b.phi - a.phi) * e), a.theta + th * e)).add(controls.target); if (fly.u === 1) fly = null; }
      controls.update(); renderer.render(scene, camera);
      const put = [];
      tags.forEach((t, i) => { const g = mv.guides[i]; t.hidden = !show || !g || !anchors[i]; if (t.hidden) return; if (t.textContent !== NAMES[g]) t.textContent = NAMES[g];
        const p = anchors[i].clone(); if (mirror) p.z *= -1; p.project(camera); const w = t.offsetWidth, h = t.offsetHeight, px = (p.x + 1) / 2 * W;
        // Beside the dot, away from the body where there is room.
        let y = (1 - p.y) / 2 * H - h / 2; const edge = y + h > H - (W < 700 ? 165 : 230) ? (W < 700 ? 132 : 180) : 8; let x = px + 22 + w < W - edge ? px + 22 : px - 22 - w; x = Math.max(8, x);
        for (const q of put) if (x < q.x + q.w + 6 && q.x < x + w + 6 && Math.abs(y - q.y) < h + 4) y = q.y + h + 4;
        put.push({ x, y, w }); t.style.transform = `translate(${x}px,${y}px)`; });
    }
  };
}
