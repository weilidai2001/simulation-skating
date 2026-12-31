// Every move: what to say about it, and the curves for the skates and the body.
// Times are seconds into the loop, distances are metres, x is forwards and z is to the right.
// Words are for quad skates, or both; `inline` holds what changes on inline skates.
// {L} and {R} become "left" and "right", and swap over when the move is shown on the other side.
import { SIDES, smooth, rad } from './skeleton.js';
import { track, later } from './motion.js';

const still = () => 0, c = v => () => v;
const wave = (T, mid, amp, at = 0) => t => mid + amp * Math.cos(2 * Math.PI * (t - at) / T); // highest at `at`
const READY = [.36, .27, .33];
const arms = (x = READY[0], y = READY[1], z = READY[2]) => () => [[x, y, z], [x, y, z]];
// Arms swing against the legs: far forward on one side when far back on the other.
const swing = (T, amp, at, x = .22) => t => SIDES.map(s => { const k = Math.cos(2 * Math.PI * (t - at) / T) * s; return [x + amp * k, .22 + .05 * Math.abs(k), .33 - .05 * k]; });
const pair = (z, o = {}) => SIDES.map(s => ({ x: still, z: t => s * z(t), ...o, ...(o.yaw ? { yaw: t => s * o.yaw(t) } : {}) }));

// Two small pushes from standing, used to start every move that needs speed. Ends at 2.25 s with the skates side by side.
const START = { r: [[.3, .12], [.95, .35, .4], [1.45, .12]], l: [[1.25, -.12], [1.8, -.34, -.45], [2.25, -.12]], rx: [[.3, 0], [.95, -.14], [1.45, 0]], lx: [[1.25, 0], [1.8, -.12], [2.25, 0]],
  rAir: [.95, 1.42, .07], lAir: [1.8, 2.22, .07], v: [[0, 0], [.3, .12], [.95, .8], [1.8, 1.35]], cz: [[0, 0], [.35, 0], [1.05, -.085], [1.35, -.03], [1.75, .08], [2, .07], [2.4, 0]] };
const toeOut = T => track([[0, 25], [.3, 34], [.95, 34], [1.4, 0], [T - .6, 0]], T);
const started = (T, o) => ({ T, v: track([...START.v, ...o.v], T), feet: [
  { x: track([...START.lx, ...(o.lx || [])], T), z: track([...START.l, ...(o.l || [])], T), air: [START.lAir, ...(o.lAir || [])], yaw: o.lYaw, free: o.lFree, pitch: o.lPitch },
  { x: track([...START.rx, ...(o.rx || [])], T), z: track([...START.r, ...(o.r || [])], T), air: [START.rAir, ...(o.rAir || [])], yaw: o.rYaw || toeOut(T), free: o.rFree, pitch: o.rPitch }] });

// Crossing over. `ahead` is how far in front the crossing skate lands: longer skates need more room.
const CROSS = ahead => [{ x: track([[0, .06], [.6, -.08], [.95, -.12], [1.35, -.26, -.4], [1.62, -.36]], 2), z: track([[0, -.14, .04], [.6, -.07], [.95, .03], [1.35, .24, .5], [1.52, .25]], 2), air: [[1.35, 1.98, .08]] },
  { x: track([[.35, -.08, -.1], [.62, ahead], [.95, ahead - .02], [1.7, .08]], 2), z: track([[0, .2], [.35, .4, .6], [.47, .4], [.95, -.07, .02], [1.6, .06]], 2), air: [[.35, .95, .1]] }];

const step = (T, reach, v) => { // walking: a skate on the floor stays put while the body moves over it
  const R = { x: track([[.2, -reach, -v], [.8, reach, -v]], T), z: c(.12), air: [[.2, .8, .09]], yaw: c(26), free: c(1) };
  return [{ ...later(R, T / 2, true), yaw: c(-26) }, R];
};

export const GROUPS = [['first', 'First time on skates'], ['roll', 'Rolling forwards'], ['stop', 'Stopping'], ['steer', 'Turning'], ['back', 'Going backwards']];

const LIST = [
  // ------------------------------------------------------------ first time
  { id: 'stance', name: 'Ready position', group: 'first', level: 1, why: 'Every other move starts and ends here.',
    inline: { foot: ['Skates hip-width apart, toes pointing ahead or slightly out.', 'Stand upright on your wheels. Do not let your ankles cave in.', 'Knees bent until they hide your toes.'] }, T: 5, v: still, view: [52, 12],
    say: [[0, 'Stand with your skates under your hips'], [1, 'Bend your knees and sit slightly'], [2, 'Hold: shins press the tongues of your boots'], [3.6, 'Rise a little, never to locked knees']],
    foot: ['Skates hip-width apart, toes pointing ahead or slightly out.', 'Weight spread over all four wheels of each skate.', 'Knees bent until they hide your toes.'],
    tips: ['Lean your chest slightly forward, back long.', 'Hands in front at waist height, where you can see them.', 'Look ahead, not at your skates.'],
    avoid: ['Straight legs: the skates shoot out in front', 'Leaning back', 'Arms waving behind you'], next: 'march', guides: ['weight', 'knee'],
    feet: pair(c(.12), { yaw: c(5), free: c(1) }), body: { h: track([[0, .965], [1, .95], [2, .865], [3.6, .865], [4.6, .965]], 5), pitch: track([[1, 3], [2, 16], [3.6, 16], [4.6, 3]], 5), bend: track([[1, 3], [2, 14], [3.6, 14], [4.6, 3]], 5), nod: track([[1, -4], [2, -20], [3.6, -20], [4.6, -4]], 5) },
    arms: t => { const k = smooth((t - .8) / 1.2) * (1 - smooth((t - 3.6) / 1)); const a = [.12 + .24 * k, .02 + .25 * k, .3 + .03 * k]; return [a, a]; } },
  { id: 'march', name: 'March on the spot', group: 'first', level: 1, why: 'Teaches you to stand on one skate without rolling.', T: 2, v: still, view: [55, 12],
    say: [[0, 'Weight on your {L} skate, lift the {R}'], [1, 'Weight on your {R} skate, lift the {L}']],
    foot: ['Heels close, toes apart, like a V. That stops you rolling.', 'Lift the whole skate straight up, a few centimetres.', 'Put all four wheels down together.'],
    tips: ['Move your hips over the standing skate before you lift the other.', 'Knees stay bent the whole time.', 'Hands in front.'],
    avoid: ['Skates parallel: they will roll away', 'Lifting before your weight has moved', 'Looking down'], next: 'fall', guides: ['weight'],
    feet: step(2, 0, 0), body: { h: c(.885), cz: wave(2, 0, -.075, .5), roll: wave(2, 0, -3, .5) }, arms: arms() },
  { id: 'fall', name: 'Fall safely and get up', group: 'first', level: 1, why: 'Practise this before you roll. A small, planned fall does not hurt with pads on.',
    inline: { foot: ['Getting up, put the front skate flat with your knee over it.', 'Dig the front wheel of the back skate into the floor so you do not roll.', 'Stand up with your skates in a V.'] }, T: 11, v: still, view: [48, 14],
    say: [[0, 'Feel a wobble? Hands in front'], [.8, 'Bend low, hands off the floor'], [1.7, 'One knee pad down'], [2.6, 'Then the other. Make fists'], [4.4, 'To get up, put your {L} skate flat in front'], [5.6, 'Both hands on that knee'], [6.6, 'Push down through the knee and stand'], [8.4, 'Bring your skates together and settle']],
    foot: ['Getting up, put the front skate flat with your knee over it.', 'Keep the back toe stop on the floor so you do not roll.', 'Stand up with your skates in a V.'],
    tips: ['Fall forwards and small: squat, then knee pads.', 'Curl your hands into fists to keep fingers away from wheels.', 'Push up with your legs. Hands go on your knee, not the floor.'],
    avoid: ['Falling backwards on your tailbone', 'Reaching down with straight arms', 'Trying to stand up from both skates at once'], next: 'duck', guides: [], fists: true,
    feet: [{ x: track([[2.5, .22], [3.2, -.42], [4.4, -.42], [5.4, .24], [8.4, .24], [9.3, 0], [10.9, 0], [1, 0], [1.7, .22]].sort((a, b) => a[0] - b[0]), 11), z: c(-.12), air: [[1, 1.7, .06], [2.5, 3.2, .04], [4.4, 5.4, .06], [8.5, 9.3, .05]], yaw: c(-4), free: c(1), pitch: track([[0, 0], [2.4, 0], [3.2, 66], [4.4, 66], [5.3, 0]], 11) },
      { x: track([[0, 0], [1.6, 0], [2.4, -.42], [6.8, -.42], [7.9, 0]], 11), z: c(.12), air: [[1.65, 2.4, .02], [6.95, 7.9, .05]], yaw: c(4), free: c(1), pitch: track([[0, 0], [1.6, 0], [2.4, 66], [6.7, 60], [7.7, 0]], 11) }],
    body: { h: track([[0, .9], [1.6, .67], [2.5, .505], [5.8, .505], [7.7, .8], [9.4, .9]], 11), px: track([[0, -.08], [1.6, -.1], [2.5, 0], [5.6, 0], [6.6, .1], [7.7, .06], [9.2, -.08]], 11), cz: track([[0, 0], [.6, 0], [1.1, .09], [1.5, .09], [2, -.07], [2.6, 0], [4.4, .05], [5.4, .02], [6.8, -.08], [7.8, -.08], [8.5, .08], [9.2, .08], [10.2, 0]], 11), pitch: track([[0, 15], [1.6, 30], [2.6, 8], [5.4, 8], [6.6, 32], [7.8, 26], [9.4, 15]], 11), bend: track([[0, 14], [5, 10], [6.4, 24], [9.4, 14]], 11), nod: track([[0, -20], [2.6, -10], [6.6, -26], [9.4, -20]], 11),
      kneel: track([[1.5, 0], [2.4, 1], [6, 1], [7.4, 0]], 11), onKnee: track([[5.2, 0], [5.9, 1], [7.2, 1], [8, 0]], 11) },
    arms: t => { const k = smooth((t - .8) / 1.6) * (1 - smooth((t - 7) / 2)); const a = [.36, .27 + .03 * k, .33 - .09 * k]; return [a, a]; } },
  // ------------------------------------------------------------ rolling
  { id: 'duck', name: 'Duck walk', group: 'roll', level: 1, why: 'Your first way of moving. The rolling comes by itself.', T: 2, v: c(.22), view: [58, 14],
    say: [[0, 'Step the {R} skate forward, toes out'], [1, 'Step the {L} skate forward, toes out']],
    foot: ['Heels together, toes apart, in a V.', 'Take small steps, no longer than half a skate.', 'As it gets easier, let each step roll a little.'],
    tips: ['Rock your weight fully onto each skate.', 'Knees soft, hips low.', 'Hands in front, eyes up.'],
    avoid: ['Big steps', 'Pushing straight back with your toes, as you would in shoes'], next: 'glide', guides: ['weight'],
    feet: step(2, .154, .22), body: { h: c(.875), cz: wave(2, 0, -.075, .5), roll: wave(2, 0, -4, .5) }, arms: swing(2, .06, 1.5, .33) },
  { id: 'glide', name: 'Two-foot glide', group: 'roll', level: 1, why: 'Get used to rolling while you do nothing at all.', view: [55.4, 13],
    say: [[0, 'Two small pushes to get rolling'], [1.8, 'Skates side by side, knees bent'], [3.2, 'Hold still and let it roll'], [6, 'Let the roll run out']],
    foot: ['Skates parallel, a hip-width apart.', 'Same weight on both.', 'Let one skate sit a few centimetres ahead if you feel wobbly.'],
    tips: ['Bend your knees more than feels normal.', 'Quiet upper body, hands in front.', 'Breathe out. Stiff legs make you wobble.'],
    avoid: ['Standing up tall as soon as you roll', 'Letting your skates drift apart'], next: 'swizzle', guides: ['weight', 'knee'],
    ...started(7.4, { v: [[2.9, 1.35], [5.8, .9], [7.3, 0]] }), body: { cz: track(START.cz, 7.4), h: track([[0, .89], [2.4, .87], [3.3, .85], [5.8, .85]], 7.4) }, arms: arms() },
  { id: 'swizzle', name: 'Swizzles', group: 'roll', level: 1, why: 'Move forwards with every wheel on the floor. Also called lemons or bubbles.', T: 2, v: c(1.2), view: [68, 24],
    say: [[0, 'Toes out, press your skates apart'], [.85, 'Toes in, pull them back together'], [1.75, 'Together, and go again']],
    foot: ['Start with heels close and toes out.', 'Press on the inside edges and let your skates draw a lemon shape.', 'At the widest point turn your toes in.'],
    tips: ['Bend as your skates go out, rise as they come in.', 'Weight in the middle, equal on both.', 'Squeeze your inner thighs to close.'],
    avoid: ['Going so wide that you cannot get back', 'Straight knees', 'Leaning over your toes'], next: 'stride', harder: 'back-swizzle', guides: ['weight'],
    feet: pair(wave(2, .235, -.145)), body: { h: wave(2, .855, -.05, .95), pitch: wave(2, 15, 4, .9) }, arms: wide => { const k = (1 - Math.cos(Math.PI * wide)) / 2, a = [.34, .27, .32 + .07 * k]; return [a, a]; } },
  { id: 'stride', name: 'Forward stride', group: 'roll', level: 2, why: 'Proper skating: push to the side, glide on the other leg.',
    inline: { foot: ['Turn the pushing skate out, onto its inside edge, and press with all four wheels.', 'Push to the side, not behind you.', 'Bring the skate back under your hips before it lands.'], avoid: ['Pushing back off your toes', 'Skates landing wide apart', 'Bobbing up and down'] }, T: 2, v: wave(1, 1.6, .06, .3), view: [60, 14],
    say: [[0, 'Glide on your {R} skate'], [.55, 'Push out to the side with the {R}'], [1, 'Glide on your {L} skate'], [1.55, 'Push out to the side with the {L}']],
    foot: ['Turn the pushing skate out and press with all four wheels.', 'Push to the side, not behind you.', 'Bring the skate back under your hips before it lands.'],
    tips: ['Bend the gliding knee deeply. The deeper it is, the longer the push.', 'Carry your hips over the gliding skate each time.', 'Swing your arms across from your legs, relaxed.'],
    avoid: ['Pushing back off your toe stops', 'Skates landing wide apart', 'Bobbing up and down'], next: 'one-foot', easier: 'swizzle', guides: ['weight'],
    feet: (R => [later(R, 1, true), R])({ x: track([[0, .05], [.8, .03], [1.25, -.12, -.35], [1.5, -.2], [1.85, .06]], 2), z: track([[0, .05], [.6, .085], [.85, .16], [1.25, .47, .85], [1.42, .48], [1.85, .05, 0]], 2), air: [[1.25, 1.85, .08]] }),
    body: { h: wave(1, .835, .02, .75), cz: wave(2, 0, .08, .48), roll: wave(2, 0, 4, .5), yaw: wave(2, 0, 5, .4), pitch: c(20), bend: c(16), nod: c(-26) }, arms: swing(2, .15, 1.2, .2) },
  { id: 'one-foot', name: 'One-foot glide', group: 'roll', level: 2, sided: true, why: 'Balance for strides, stops and crossovers.',
    inline: { next: 'heel-brake' }, T: 6, v: c(1.2), view: [50, 12],
    say: [[0, 'Roll on both skates'], [.7, 'Move your hips over the {R} skate'], [1.7, 'Lift the {L}, just off the floor'], [2.6, 'Hold and look ahead'], [4, 'Lower it gently, all four wheels']],
    foot: ['The {R} skate points straight ahead, flat on four wheels.', 'Lift the {L} skate beside your ankle, no higher.', 'Aim for 2 seconds, then 5.'],
    tips: ['Head, hips and gliding skate stack in one line.', 'Keep the gliding knee bent.', 'Small arm movements fix small wobbles.'],
    avoid: ['Lifting before your weight has moved', 'Swinging the lifted leg about', 'Locking the gliding knee'], next: 'plow', easier: 'glide', guides: ['weight', 'knee'],
    feet: [{ x: track([[1.5, 0], [2.6, -.1], [3.6, -.1], [4.6, 0]], 6), z: track([[1.5, -.11], [2.6, -.05], [3.6, -.05], [4.6, -.11]], 6), air: [[1.6, 4.5, .13]] }, { x: still, z: c(.11) }],
    body: { h: track([[0, .885], [1.5, .87], [4, .87], [5, .885]], 6), cz: track([[.5, 0], [1.5, .1], [4.5, .1], [5.6, 0]], 6), roll: track([[.5, 0], [1.6, 3], [4.4, 3], [5.6, 0]], 6) }, arms: t => { const k = smooth((t - .8) / 1) * (1 - smooth((t - 4.4) / 1)), a = [.36 - .08 * k, .27, .33 + .1 * k]; return [a, a]; } },
  // ------------------------------------------------------------ stopping
  { id: 'heel-brake', only: 'inline', name: 'Heel brake stop', group: 'stop', level: 1, why: 'The first stop to learn on inline skates. It uses the rubber brake behind your heel.', view: [24, 10],
    say: [[0, 'Get a little speed'], [2.3, 'Knees bent, hands in front'], [2.8, 'Slide the {R} skate ahead'], [3.5, 'Lift its toes until the brake touches'], [4.2, 'Sit down and press the heel, harder bit by bit'], [6.2, 'Stopped'], [6.7, 'Toes down, skates side by side']],
    foot: ['Most skates have the brake on the {R} heel. Check yours first.', 'Slide the brake skate forward until its heel is level with your other toes.', 'Lift the toes only a little. The back wheel stays on the floor.'],
    tips: ['Bend your {L} knee and sit, as if onto a low stool.', 'Reach both hands forward to stop you tipping back.', 'Hips and shoulders face straight ahead.'],
    avoid: ['Leaning back as you lift your toes', 'Stamping on the brake', 'Straight legs with your skates side by side'], next: 'plow', easier: 'glide', guides: ['weight', 'knee'],
    ...started(9, { v: [[3.7, 1.3], [6.2, 0]], lx: [[2.4, 0], [3.5, -.07], [6.7, -.07], [7.8, 0]], rx: [[2.6, 0], [3.5, .2], [6.7, .2], [7.8, 0]],
      rFree: track([[5.4, 0], [6, 1], [8, 1], [8.6, 0]], 9), lFree: track([[5.4, 0], [6, 1], [8, 1], [8.6, 0]], 9), rPitch: track([[3.45, 0], [4.1, -14.2], [6.6, -14.2], [7.2, 0]], 9) }),
    body: { cz: track(START.cz, 9), cx: track([[2.5, .02], [3.6, .05], [6.6, .05], [7.7, .02]], 9), h: track([[0, .89], [2.4, .865], [3.6, .84], [4.6, .775], [6.2, .775], [7.8, .89]], 9), pitch: track([[2.4, 15], [4.4, 27], [6.2, 27], [7.8, 15]], 9), nod: track([[2.4, -20], [4.4, -30], [6.2, -30], [7.8, -20]], 9) }, arms: arms(.4, .29, .3) },
  { id: 'plow', name: 'Plow stop', group: 'stop', level: 1, why: 'The first stop to learn. Both skates stay on the floor.',
    inline: { why: 'Slows you down without a brake. Both skates stay on the floor.', easier: 'heel-brake', foot: ['Skates wider than your shoulders.', 'Turn your toes in slightly and press out through your inside edges.', 'Press a little at a time until you slow.'] }, view: [66.4, 20],
    say: [[0, 'Get a little speed'], [2.3, 'Let your skates roll wide'], [3.4, 'Toes in, sit down, press outwards'], [5.6, 'Stopped'], [6.1, 'Roll your skates back together']],
    foot: ['Skates wider than your shoulders.', 'Turn your toes in slightly and press out through the inside wheels.', 'Press a little at a time until you slow.'],
    tips: ['Sit as if onto a high stool.', 'Weight in the middle, slightly back.', 'Hands in front to stop you tipping forward.'],
    avoid: ['Toes so far in that your skates meet', 'Standing tall as you brake', 'Trying it fast before it works slowly'], next: 't-stop', guides: ['weight'],
    ...started(8.4, { v: [[2.8, 1.35], [3.4, 1.2], [5.5, 0], [5.8, 0], [6.7, .62], [7.2, .52], [8.2, 0]], r: [[2.4, .12], [3.35, .41], [5.8, .43], [7.6, .12]], l: [[2.4, -.12], [3.35, -.41], [5.8, -.43], [7.6, -.12]],
      rYaw: track([[0, 25], [.3, 34], [.95, 34], [1.4, 0], [3.1, 0], [3.7, -22], [7.4, -20]], 8.4), lYaw: track([[0, 0], [3.1, 0], [3.7, 22], [7.4, 20], [8, 0]], 8.4), rFree: track([[3.3, 0], [3.7, 1], [5.8, 1], [6.4, 0]], 8.4), lFree: track([[3.3, 0], [3.7, 1], [5.8, 1], [6.4, 0]], 8.4) }),
    body: { cz: track(START.cz, 8.4), h: track([[0, .89], [2.4, .87], [3.7, .765], [5.6, .765], [7.2, .88]], 8.4), pitch: track([[2.4, 15], [3.7, 24], [5.6, 24], [7.2, 15]], 8.4), nod: track([[2.4, -20], [3.7, -28], [5.6, -28], [7.2, -20]], 8.4) }, arms: arms(.38, .29, .34) },
  { id: 't-stop', name: 'T-stop', group: 'stop', level: 2, sided: true, why: 'A smooth stop that works at everyday speeds.',
    inline: { next: 'slalom', foot: ['The two skates make a T: {R} skate sideways, behind the {L} heel.', 'Drag all four wheels on their inside edges, not just the toe.', 'Press harder bit by bit to slow down.'] }, view: [48.4, 20],
    say: [[0, 'Get a little speed'], [2.3, 'All your weight on the {L} skate'], [2.8, 'Turn the {R} skate out behind it'], [3.5, 'Touch down and drag, lightly at first'], [5.5, 'Stopped'], [6.2, 'Skates side by side again']],
    foot: ['The two skates make a T: {R} skate sideways, behind the {L} heel.', 'Drag all four wheels, not just the edge.', 'Press harder bit by bit to slow down.'],
    tips: ['Keep most of your weight on the front leg, knee bent.', 'Turn the whole leg out from the hip, not only the ankle.', 'Hips and shoulders stay facing forward.'],
    avoid: ['Weight on the back skate: it spins you round', 'Dropping the back skate hard', 'Letting your hips twist open'], next: 'toe-stop', easier: 'one-foot', guides: ['weight', 'knee'],
    ...started(8.4, { v: [[3.4, 1.25], [5.5, 0]], l: [[2.4, -.12], [3.4, -.06], [6, -.06], [7, -.12]], lx: [[2.4, 0], [3.3, .07], [6, .07], [7.2, 0]], r: [[2.7, .12], [3.5, -.02], [6.1, -.02], [6.9, .12]], rx: [[2.7, 0], [3.5, -.19], [6.1, -.19], [6.9, 0]], rAir: [[2.7, 3.5, .07], [6.15, 6.9, .06]],
      rYaw: track([[0, 25], [.3, 34], [.95, 34], [1.4, 0], [2.7, 0], [3.4, 80], [6.1, 80], [6.85, 0]], 8.4), rFree: track([[2.5, 0], [2.7, 1], [6.9, 1], [7.2, 0]], 8.4), lFree: track([[5, 0], [5.5, 1], [7.4, 1], [8, 0]], 8.4) }),
    body: { cz: track([...START.cz.slice(0, 5), [2.1, .055], [2.75, -.09], [3.4, -.055], [5.9, -.055], [6.9, -.09], [7.6, 0]], 8.4), cx: track([[2.4, .02], [3.3, .04], [6, .05], [7, .02]], 8.4), h: track([[0, .89], [2.4, .865], [3.6, .84], [5.8, .84], [7.2, .89]], 8.4) }, arms: arms(.34, .27, .37) },
  { id: 'toe-stop', only: 'quad', name: 'Toe-stop drag', group: 'stop', level: 2, sided: true, why: 'Uses the rubber stop on the front of a roller skate.', view: [38.4, 13],
    say: [[0, 'Get a little speed'], [2.3, 'All your weight on the {L} skate'], [2.8, 'Reach the {R} skate behind you'], [3.5, 'Lower the toe stop and drag it'], [5.6, 'Stopped'], [6.2, 'Skates side by side again']],
    foot: ['The {R} skate trails straight behind, heel up.', 'Touch the rubber stop down softly, then press.', 'Point the toe straight back, or it steers you.'],
    tips: ['Sit low on the front knee.', 'Chest up, hands in front.', 'Hips square to where you are going.'],
    avoid: ['Stamping the stop down', 'Putting the stop down in front of you', 'Leaning back over the dragging leg'], next: 'slalom', easier: 't-stop', guides: ['weight', 'knee'],
    ...started(8.4, { v: [[3.4, 1.25], [5.6, 0]], l: [[2.4, -.12], [3.4, -.08], [6, -.08], [7, -.12]], lx: [[2.4, 0], [3.3, .09], [6, .09], [7.2, 0]], r: [[2.7, .12], [3.5, .08], [6.1, .08], [6.9, .12]], rx: [[2.7, 0], [3.5, -.4], [6.1, -.4], [6.9, 0]], rAir: [[2.7, 3.5, .06], [6.15, 6.9, .06]],
      rYaw: track([[0, 25], [.3, 34], [.95, 34], [1.4, 0], [7.9, 0]], 8.4), rFree: track([[2.5, 0], [2.7, 1], [6.9, 1], [7.2, 0]], 8.4), lFree: track([[5, 0], [5.6, 1], [7.4, 1], [8, 0]], 8.4), rPitch: track([[2.7, 0], [3.4, 38], [6.1, 38], [6.8, 0]], 8.4) }),
    body: { cz: track([...START.cz.slice(0, 5), [2.1, .055], [2.75, -.09], [3.4, -.07], [5.9, -.07], [6.9, -.09], [7.6, 0]], 8.4), cx: track([[2.4, .02], [3.3, .035], [6, .035], [7, .02]], 8.4), h: track([[0, .89], [2.4, .865], [3.6, .8], [5.8, .8], [7.2, .89]], 8.4) }, arms: arms(.36, .28, .35) },
  // ------------------------------------------------------------ turning
  { id: 'slalom', name: 'Lean and steer', group: 'steer', level: 2, why: 'Roller skates steer when you lean. Weave between cones to feel it.',
    inline: { why: 'Inline skates steer when you lean onto their edges. Weave between cones to feel it.' }, T: 2.8, v: c(1.5), cones: true, view: [72, 20],
    say: [[0, 'Lean to your {L}, skates curve {L}'], [1.4, 'Lean to your {R}, skates curve {R}']],
    foot: ['Skates parallel, one slightly ahead.', 'Press the edges on the side you are turning to.', 'Both skates follow the same curve.'],
    tips: ['Look where you want to go. Head first, then shoulders, then hips.', 'Lean from your ankles, not your waist.', 'Sink into each curve, rise between them.'],
    avoid: ['Twisting your skates round by force', 'Leaning only your upper body', 'Staring at the cone'], next: 'crossover', easier: 'glide', guides: ['weight'],
    feet: SIDES.map(s => { const w = 2 * Math.PI / 2.8, z = t => .33 * Math.sin(w * t), n = t => Math.atan(.33 * w * Math.cos(w * t) / 1.5);
      return { x: t => -s * .1 * Math.sin(n(t)) + s * .03, z: t => z(t) + s * .1 * Math.cos(n(t)) }; }),
    body: { h: wave(1.4, .86, -.025, .7), cz: t => .22 * Math.sin(2 * Math.PI * t / 2.8), roll: t => -7 * Math.sin(2 * Math.PI * t / 2.8), yaw: wave(2.8, 0, 17, -.05), twist: wave(2.8, 0, 10, -.3), turn: wave(2.8, 0, 12, -.4) }, arms: arms(.33, .26, .36) },
  { id: 'crossover', name: 'Crossovers', group: 'steer', level: 3, sided: true, why: 'Keep your speed, or gain some, while going round a bend.', inline: { feet: CROSS(.32) }, T: 2, v: c(2), R: 2.8, view: [64, 22],
    say: [[0, 'Push out with the outside skate, the {R}'], [.4, 'Cross it over in front'], [.95, 'Land it inside, push under with the {L}'], [1.4, 'Bring the {L} back inside the curve']],
    foot: ['The outside skate crosses over the front of the inside one.', 'Set it down flat, already pointing round the curve.', 'The inside skate pushes underneath you, towards the outside.'],
    tips: ['Lean the whole body into the circle.', 'Turn your chest and eyes to the middle of the circle.', 'Knees very bent, so there is room to cross.'],
    avoid: ['Stepping up high instead of across', 'Straight legs', 'Leaning in with your shoulders only'], next: 'back-swizzle', easier: 'slalom', guides: ['weight'],
    feet: CROSS(.24),
    body: { h: wave(1, .83, .015, .1), cz: wave(2, -.107, .02, 1.65), roll: c(-9), yaw: wave(2, -6, 5, .2), twist: c(-14), turn: c(-14), pitch: c(20), bend: c(12), nod: c(-24) },
    arms: t => { const k = Math.cos(Math.PI * (t - .2)); return [[.12 - .04 * k, .24, .42], [.38 + .05 * k, .24, .26]]; } },
  // ------------------------------------------------------------ backwards
  { id: 'back-swizzle', name: 'Backward swizzles', group: 'back', level: 2, why: 'The easiest way to go backwards. Same lemon shape, in reverse.',
    inline: { avoid: ['Leaning forward onto your toes', 'Skating backwards without looking', 'Going too wide'] }, T: 2.2, v: c(-.9), back: true, view: [60, 24],
    say: [[0, 'Heels out, press your skates apart'], [.95, 'Heels in, pull them together'], [1.95, 'Together, and go again']],
    foot: ['Start with toes close and heels apart.', 'Push from the inside edges, heels leading.', 'At the widest point draw your heels in.'],
    tips: ['Sit, with your weight over the middle of your skates.', 'Look over one shoulder to see where you are going.', 'Keep your chest up and hands in front.'],
    avoid: ['Leaning forward onto your toe stops', 'Skating backwards without looking', 'Going too wide'], next: 'turn', easier: 'swizzle', guides: ['weight'],
    feet: pair(wave(2.2, .22, -.12)), body: { h: wave(2.2, .855, -.045, 1.05), cx: c(0), pitch: c(12), bend: c(10), nod: c(-10), twist: c(18), turn: c(58) }, arms: arms(.32, .27, .38) },
  { id: 'turn', name: 'Turn forwards to backwards', group: 'back', level: 3, sided: true, why: 'Swap direction without stopping.', T: 8, v: c(1.1), view: [58, 16],
    say: [[0, 'Glide forwards, knees bent'], [1.5, 'Turn your head and shoulders first'], [2, 'Rise, get light, let your hips follow'], [2.9, 'Bend again. You are rolling backwards'], [5.5, 'Head and shoulders lead again'], [6, 'Rise and turn to face forwards'], [6.9, 'Bend and glide']],
    foot: ['Skates close together, under your hips.', 'As you rise, pivot on your front wheels with your heels just off the floor.', 'Land the turn with skates parallel and weight in the middle.'],
    tips: ['Bend, rise, turn, bend: the rise takes the weight off your wheels.', 'Shoulders start the turn and hips finish it.', 'Arms close in while you spin, then open to stop it.'],
    avoid: ['Turning with straight, heavy legs', 'Looking down', 'Stopping halfway: sideways skates do not roll'], easier: 'back-swizzle', guides: ['weight'],
    ...(() => { const spin = t => -180 * (smooth((t - 2) / .9) + smooth((t - 6) / .9)), up = t => Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 1.9) / 1.1))) ** 2 + Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 5.9) / 1.1))) ** 2;
      const lead = t => -30 * (Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 1.4) / 1.4))) ** 2 + Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 5.4) / 1.4))) ** 2), backwards = t => smooth((t - 2.6) / .8) * (1 - smooth((t - 5.6) / .8));
      return { feet: SIDES.map(s => ({ x: t => -s * .1 * Math.sin(rad(spin(t))), z: t => s * .1 * Math.cos(rad(spin(t))), yaw: spin, free: c(1), pitch: t => 14 * up(t) })),
        body: { h: t => .865 + .085 * up(t), cx: c(0), yaw: spin, twist: t => lead(t) - 20 * backwards(t), turn: t => lead(t) * .8 - 58 * backwards(t), pitch: t => 14 - 9 * up(t), bend: t => 12 - 8 * up(t), nod: t => -18 + 12 * up(t) },
        arms: t => { const a = [.35 - .07 * up(t), .27, .35 - .13 * up(t)]; return [a, a]; } }; })() }
];
// The two kinds of skate share the curves. A move may be for one kind only, or say some things differently on inlines.
export const KINDS = { inline: 'Inline', quad: 'Quad' };
const made = {};
export const catalog = kind => made[kind] ||= (moves => ({ kind, moves, byId: Object.fromEntries(moves.map(m => [m.id, m])) }))(LIST.filter(m => !m.only || m.only === kind).map(m => ({ ...m, ...(m[kind] || {}) })));
export const words = (s, mirror) => s.replaceAll('{L}', mirror ? 'right' : 'left').replaceAll('{R}', mirror ? 'left' : 'right');
export const phaseAt = (m, t) => { let i = m.say.length - 1; while (i > 0 && m.say[i][0] > t + 1e-6) i--; return i; };
