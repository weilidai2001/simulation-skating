import { makeStage, VIEWS } from './stage.js';
import { makeMap } from './footmap.js';
import { MOVES, GROUPS, byId, words, phaseAt } from './moves.js';
import { LESSONS, build, minutes } from './lessons.js';
import { sample } from './motion.js';

const $ = id => document.getElementById(id), LEVEL = ['', 'Easy', 'Medium', 'Harder'];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rsc-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rsc-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
// tau runs on without end, so the floor keeps rolling; the place in the loop is tau modulo the move's length.
let mv = null, tau = 0, mirror = false, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, rate = 1, phase = -1, shown = '';
let tab = 'mv', work = null, sound = null, lock = null, stage, map;
try { stage = makeStage($('stage'), $('view')); map = makeMap($('feet')); } catch (e) { console.error(e); $('cue').textContent = 'The 3D view could not start. Try a browser with WebGL turned on.'; }

const plain = s => words(s, mirror), rich = s => plain(s).replace(/\b(left|right)\b(?! angle)/g, (w) => `<b class="${w[0]}">${w}</b>`);
const where = () => ((tau % mv.T) + mv.T) % mv.T;

// ---------------------------------------------------------------- showing one move
function show(id, flip = false, now = false) { mv = byId[id]; mirror = flip; tau = 0; phase = -1; stage.load(mv, flip, now); $('name').textContent = mv.name; $('swap').hidden = !mv.sided; info(); draw(); markViews(); }
function pick(id, push = true) { if (work) return; show(id); list(); if (push) history.replaceState(null, '', '#' + id); store.set('last', id); }
function info() {
  const li = a => a.map(x => `<li>${rich(x)}</li>`).join(''), go = (id, label) => id ? `<button data-mv="${id}">${label}: ${byId[id].name}</button>` : '';
  $('info').innerHTML = `<p class="why">${mv.why}</p><section><h3>Step by step</h3><ol id="phases">${mv.say.map(([t, s]) => `<li><button data-t="${t}"><span>${rich(s)}</span></button></li>`).join('')}</ol></section>
    <section><h3>Your feet</h3><ul>${li(mv.foot)}</ul></section><section><h3>Your body</h3><ul>${li(mv.tips)}</ul></section>
    <section class="avoid"><h3>Watch out for</h3><ul>${li(mv.avoid)}</ul><div class="swap">${go(mv.next, 'Next')}${go(mv.easier, 'Easier')}</div></section>`;
}
function draw() {
  const s = sample(mv, tau), t = where(), p = phaseAt(mv, t); stage.pose(s, tau); map(mv, s, tau, mirror);
  const l = Math.round(s.share[mirror ? 1 : 0] * 20) * 5, say = s.knees ? ['', ''] : [l + '%', 100 - l + '%'];
  if (say.join() !== shown) { shown = say.join(); $('wl').textContent = say[0]; $('wr').textContent = say[1]; }
  if (p !== phase) { phase = p; if (!work || !work.steps[work.i]?.gap) $('cue').innerHTML = rich(mv.say[p][1]); document.querySelectorAll('#phases button').forEach((b, i) => b.setAttribute('aria-current', i === p)); }
  if (document.activeElement !== $('depth') || playing) $('depth').value = t / mv.T * 1000;
}
const seek = t => { setPlay(false); tau = Math.floor(tau / mv.T) * mv.T + t; draw(); };

// ---------------------------------------------------------------- lists
const SAFE = '<p class="safe">Wear a helmet, wrist guards, knee pads and elbow pads, like the skater here. Start on a smooth, flat, dry place away from traffic and slopes. The skater is a simplified model, so if you can, learn with a teacher too.</p>';
function list() {
  if (work) return steps();
  const done = store.get('done', {});
  $('panel').innerHTML = tab === 'mv'
    ? GROUPS.map(([g, n]) => `<h2>${n}</h2>` + MOVES.filter(m => m.group === g).map(m => `<button class="item" data-mv="${m.id}" aria-current="${m === mv}"><span>${m.name}</span><small>${LEVEL[m.level]}</small></button>`).join('')).join('') + SAFE
    : LESSONS.map(l => { const d = done[l.id]; return `<div class="card"><h3>${l.name}</h3><p>${l.about}</p><p class="meta">${minutes(l)} min. ${l.where}.${d ? ` Done ${d.n === 1 ? 'once' : d.n + ' times'}.` : ''}</p><button class="go" data-go="${l.id}">Start</button></div>`; }).join('') + SAFE;
}
const span = n => n < 60 ? `${n} s` : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, spoken = n => n < 60 ? `${n} seconds` : n % 60 ? `${Math.floor(n / 60)} minute${n < 120 ? '' : 's'} ${n % 60}` : `${n / 60} minute${n === 60 ? '' : 's'}`;
const title = s => byId[s.move].name + (byId[s.move].sided ? (s.mirror ? ', other side' : ', first side') : '');
function steps() { $('panel').innerHTML = `<h2>${work.l.name}</h2><ol id="steps">${work.steps.map((s, i) => s.gap ? '' : `<li data-i="${i}"><span>${title(s)}</span><span>${span(s.secs)}</span></li>`).join('')}</ol>`; mark(); }
function mark() { const at = work.i | 1; document.querySelectorAll('#steps li').forEach(li => { const i = +li.dataset.i; li.classList.toggle('past', i < at); li.setAttribute('aria-current', i === at); if (i === at && innerWidth > 820) li.scrollIntoView({ block: 'nearest' }); }); }

// ---------------------------------------------------------------- guided lesson
function beep(f = 660, d = .12) { if (!sound) return; const o = sound.createOscillator(), g = sound.createGain(), n = sound.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.18, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g).connect(sound.destination); o.start(n); o.stop(n + d); }
function speak(s) { if (!$('voice').checked || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = 'en-GB'; speechSynthesis.speak(u); }
const wake = async on => { try { if (on) lock = await navigator.wakeLock?.request('screen'); else { await lock?.release(); lock = null; } } catch { /* the screen may dim */ } };
document.addEventListener('visibilitychange', () => { if (work && !work.paused && document.visibilityState === 'visible') wake(true); });
function begin(id) {
  const l = LESSONS.find(x => x.id === id); try { sound ||= new AudioContext(); sound.resume(); } catch { /* no sound */ }
  work = { l, steps: build(l), i: 0, left: 0, paused: false, tip: 0 }; layout(true); wake(true); rate = 1; $('speed').textContent = 'Speed 1×'; steps(); step(0); if (innerWidth <= 820) scrollTo(0, 0);
}
function layout(on) { document.body.classList.toggle('work', on); $('work').hidden = $('count').hidden = !on; $('learn').hidden = $('tabs').hidden = on; $('end').hidden = true; $('pause').textContent = 'Pause'; }
function step(i) {
  if (i >= work.steps.length) return finish();
  work.i = i = Math.max(0, i); const s = work.steps[i]; work.left = s.gap || s.secs; work.tip = 0;
  if (mv.id !== s.move || mirror !== s.mirror) show(s.move, s.mirror); else { phase = -1; draw(); }
  if (s.gap) { $('name').textContent = 'Next: ' + title(s); $('cue').textContent = `Goal: ${s.goal}`; speak(`Next, ${title(s)}, ${spoken(s.secs)}. Goal: ${s.goal}.`); }
  else { $('name').textContent = title(s); beep(880, .25); }
  mark(); tick();
}
const tick = () => { const n = Math.max(0, Math.ceil(work.left)); $('big').textContent = n < 60 ? n : span(n); $('unit').textContent = n < 60 ? 'seconds' : 'minutes'; };
function advance(dt) {
  const s = work.steps[work.i], was = Math.ceil(work.left); work.left -= dt; const n = Math.ceil(work.left);
  if (n !== was && n > 0 && n <= 3) beep();
  // A spoken reminder now and then: feet, body, feet, body.
  if (!s.gap && n !== was && n > 8 && (s.secs - n) % 20 === 6) { const m = byId[s.move], k = work.tip++, a = k % 2 ? m.tips : m.foot; speak(plain(a[(k >> 1) % a.length])); }
  if (work.left <= 0) return step(work.i + 1); tick();
}
function finish() {
  const { l } = work, done = store.get('done', {}); done[l.id] = { n: (done[l.id]?.n || 0) + 1, at: Date.now() }; store.set('done', done);
  speak('Lesson done. Well done.'); beep(880, .4); leave(); $('sum').textContent = `${l.name}, ${minutes(l)} minutes.`; $('end').hidden = false; $('again').dataset.go = l.id; $('again').focus();
}
function leave() { const id = mv.id; work = null; wake(false); layout(false); pick(id, false); }

// ---------------------------------------------------------------- controls
$('views').innerHTML = Object.entries(VIEWS).map(([v, n]) => `<button data-v="${v}">${n}</button>`).join('');
const markViews = () => document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === stage.view));
const setPlay = p => { playing = p; $('play').textContent = p ? 'Pause' : 'Play'; };
const pause = () => { work.paused = !work.paused; $('pause').textContent = work.paused ? 'Carry on' : 'Pause'; wake(!work.paused); if (work.paused) window.speechSynthesis?.cancel(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) { stage.go(d.v); markViews(); }
  else if (d.t) { if (work) { if (!work.paused) pause(); tau = Math.floor(tau / mv.T) * mv.T + +d.t; draw(); } else seek(+d.t); if (innerWidth <= 820) scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (d.mv && !work) { pick(d.mv); $('end').hidden = true; if (innerWidth <= 820) scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (d.go) begin(d.go);
});
for (const [id, v] of [['tab-mv', 'mv'], ['tab-le', 'le']]) $(id).onclick = () => setTab(v);
function setTab(v) { tab = v; for (const x of ['mv', 'le']) $('tab-' + x).setAttribute('aria-selected', x === v); $('panel').setAttribute('aria-labelledby', 'tab-' + v); list(); $('panel').scrollTop = 0; if (innerWidth <= 820) document.querySelector('aside').scrollIntoView({ behavior: 'smooth' }); }
$('play').onclick = () => setPlay(!playing);
$('depth').oninput = e => seek(Math.min(.9999, e.target.value / 1000) * mv.T);
$('speed').onclick = e => { rate = rate === 1 ? .5 : rate === .5 ? .25 : 1; e.target.textContent = 'Speed ' + { 1: '1×', .5: '½×', .25: '¼×' }[rate]; };
$('swap').onclick = () => { const at = tau, v = stage.view; show(mv.id, !mirror, true); if (v) stage.go(v, true); tau = at; draw(); markViews(); };
$('guides').onchange = e => { stage.guides(e.target.checked); store.set('guides', e.target.checked); };
$('voice').checked = store.get('voice', true); $('voice').onchange = e => { store.set('voice', e.target.checked); if (!e.target.checked) window.speechSynthesis?.cancel(); };
$('pause').onclick = pause; $('next').onclick = () => step(work.i % 2 ? work.i + 1 : work.i + 2); $('prev').onclick = () => step((work.i | 1) - 3);
$('stop').onclick = () => { window.speechSynthesis?.cancel(); leave(); }; $('back').onclick = () => { $('end').hidden = true; };
$('view').addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); work ? pause() : setPlay(!playing); } const r = { ArrowLeft: -.12, ArrowRight: .12 }[e.key]; if (r) { e.preventDefault(); stage.nudge(r); } });

let last = 0;
function frame(now) {
  const real = Math.min(1, (now - last) / 1000); last = now;
  if (work ? !work.paused : playing && $('end').hidden) { tau += Math.min(.1, real) * (work ? 1 : rate); draw(); if (work) advance(real); }
  stage.render(real); requestAnimationFrame(frame);
}
if (stage && map) {
  stage.onOrbit = markViews; stage.guides($('guides').checked = store.get('guides', true));
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (byId[id] && !work) pick(id, false); });
  const first = location.hash.slice(1); pick(byId[first] ? first : byId[store.get('last')] ? store.get('last') : 'stance', false); if (first === 'lessons') setTab('le'); stage.go('best', true); if (!playing) setPlay(false);
  requestAnimationFrame(n => { last = n; frame(n); });
  // For pictures and checks: coach.pose('stride', 1.2)
  window.coach = { ids: MOVES.map(m => m.id), pose(id, t, view = 'best', flip = false) { setPlay(false); if (mv.id !== id || mirror !== flip) { show(id, flip, true); list(); } tau = t; draw(); stage.go(view, true); stage.render(0); markViews(); }, stage, get work() { return work; } };
}
