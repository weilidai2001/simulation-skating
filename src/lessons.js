// Guided practice: minutes on each move, in the order most people learn them.

const s = (move, secs, goal, only) => ({ move, secs, goal, only });
export const LESSONS = [
  { id: 'first', name: 'First time on skates', where: 'Start on grass or carpet, then a smooth flat floor', about: 'Stand, fall and take your first steps. Do this lesson until it feels boring.',
    set: [s('stance', 60, 'Hold the ready position for 10 seconds without moving your skates'), s('march', 60, '10 lifts on each side'), s('fall', 120, 'Get down and up 4 times'), s('duck', 90, 'Cross the room twice'), s('glide', 90, 'Roll for a count of 3')] },
  { id: 'rolling', name: 'Start rolling', where: 'Smooth, flat and empty, away from traffic', about: 'Build speed without lifting your skates, then learn to lose it again.',
    set: [s('stance', 30, 'Shins against your boots'), s('glide', 90, 'Roll for a count of 5'), s('swizzle', 120, '6 in a row without stopping'), s('heel-brake', 120, 'Stop at a line you picked'), s('plow', 60, 'Slow down 5 times'), s('plow', 150, 'Stop at a line you picked', 'quad'), s('fall', 60, 'Twice, slowly')] },
  { id: 'stride', name: 'Find your stride', where: 'Smooth and flat, 20 metres or more', about: 'One-leg balance first, then the long side push that makes skating feel easy.',
    set: [s('swizzle', 60, 'Warm up, knees deep'), s('one-foot', 120, '2 seconds on each side'), s('stride', 180, 'Count to 2 on every glide'), s('heel-brake', 60, '3 clean stops'), s('plow', 60, '3 clean stops', 'quad')] },
  { id: 'stops', name: 'Stop with confidence', where: 'Smooth and flat, with a line to stop at', about: 'Three stops, easiest first. Learn these before you go anywhere with a slope.',
    set: [s('heel-brake', 120, 'Quiet touch, then press'), s('plow', 90, 'Stop within 3 metres'), s('one-foot', 60, 'Steady on both sides'), s('t-stop', 150, 'Straight line, no spin'), s('toe-stop', 120, 'Quiet touch, then press')] },
  { id: 'turns', name: 'Turn and go backwards', where: 'A rink or an empty court', about: 'For when strides and stops feel easy.',
    set: [s('slalom', 90, 'Weave 6 cones or bottles'), s('crossover', 180, 'Once round each way'), s('back-swizzle', 120, '6 in a row, looking behind'), s('turn', 150, 'Turn without stopping')] }
];
export const GAP = 8; // seconds to get set between moves
export function build(l, { kind, byId }) { // for the skates you wear; moves that favour one side are split in two halves
  const work = l.set.filter(x => byId[x.move] && (!x.only || x.only === kind)).flatMap(x => byId[x.move].sided ? [false, true].map(mirror => ({ ...x, secs: x.secs / 2, mirror })) : [{ ...x, mirror: false }]);
  return work.flatMap(w => [{ gap: GAP, move: w.move, mirror: w.mirror, goal: w.goal, secs: w.secs }, w]);
}
export const minutes = (l, cat) => Math.round(build(l, cat).reduce((a, x) => a + (x.gap || x.secs), 0) / 60);
