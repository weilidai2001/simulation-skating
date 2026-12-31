// The coach's voice. Every line is recorded ahead of time (see tools/record-voice.mjs) and kept in voice/,
// under a name made from its words, so a changed line can never play an old recording.
import { catalog, words, KINDS } from './moves.js';
import { LESSONS, build } from './lessons.js';

const NUM = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const count = n => n < 20 ? NUM[n] : TENS[n / 10 | 0] + (n % 10 ? ' ' + NUM[n % 10] : '');
const tidy = s => s.replace(/\d+/g, n => count(+n)).replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/Goal: ./, g => g.toUpperCase().replace("GOAL", "Goal"));
const time = n => { const m = n / 60 | 0, s = n % 60; return [m && `${m} minute${m > 1 ? 's' : ''}`, s && `${s} seconds`].filter(Boolean).join(' '); };
export const DONE = 'Lesson done. Well done.';
export const title = (s, byId) => byId[s.move].name + (byId[s.move].sided ? (s.mirror ? ', other side' : ', first side') : '');
export const intro = (s, byId) => tidy(`Next, ${title(s, byId)}, ${time(s.secs)}. Goal: ${s.goal}.`);
// A reminder now and then: feet, body, feet, body.
const EVERY = 20, FIRST = 6, QUIET = 8;
export const isTip = (s, left) => left > QUIET && (s.secs - left) % EVERY === FIRST;
export const tip = (s, n, byId) => { const m = byId[s.move], a = n % 2 ? m.tips : m.foot; return tidy(words(a[(n >> 1) % a.length], s.mirror)); };
export const clip = s => { let a = 0x811c9dc5, b = 0x1234567; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b + c, 0x5bd1e995) ^ (b >>> 13); } return 'voice/' + [a, b].map(x => (x >>> 0).toString(16).padStart(8, '0')).join('') + '.mp3'; };

// What will be said in one step of a lesson, and everything the coach can ever say.
export function script(s, byId) { if (s.gap) return [intro(s, byId)]; const out = []; for (let left = s.secs - 1, n = 0; left > 0; left--) if (isTip(s, left)) out.push(tip(s, n++, byId)); return out; }
export const everyLine = () => [...new Set([DONE, ...Object.keys(KINDS).flatMap(k => { const c = catalog(k); return LESSONS.flatMap(l => build(l, c).flatMap(s => script(s, c.byId))); })])];

// One player for everything: phones only let a page make sound from a player that was started by a tap.
export function makeVoice() {
  const a = new Audio(); let on = true, held = false; const ready = new Map();
  const play = () => a.play().catch(() => { /* cut short by the next line, or no sound here */ });
  return {
    set on(v) { on = v; if (!v) a.pause(); }, get src() { return a.src; }, get audio() { return a; },
    say(s) { if (!on) return; held = false; a.src = clip(s); play(); },
    soon(lines) { if (on) for (const s of lines) if (!ready.has(s)) { const p = new Audio(); p.preload = 'auto'; p.src = clip(s); ready.set(s, p); } },
    hold() { held = !a.paused && !a.ended; a.pause(); }, resume() { if (held && on) play(); held = false; },
    stop() { held = false; a.pause(); ready.clear(); }
  };
}
