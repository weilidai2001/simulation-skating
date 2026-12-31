# Roller Skating Coach

Learn to skate, on inline or quad skates, from a 3D skater you can turn and look at from any angle: where your feet go, how your body
moves and which skate carries your weight.

**Use it live:** https://weilidai2001.github.io/simulation-skating/

![A 3D skater in a helmet and pads pushing out to the side, with orange and blue tracks on the floor behind the skates](preview.jpg)

**To open it offline:** double-click `index.html`. The page is one self-contained file; keep the `voice` folder next to it if you want the
spoken lessons.

## What it does

- **Inline or quad.** Inline skates are the default and lean onto their edges. Each kind has its own stop: a heel brake on
  inlines, a toe stop on quads.
- **Moves.** Fifteen for each kind, from standing up and falling safely to stops, crossovers and going backwards. Drag to look
  around, slow it down, or click a step to hold that moment. Moves that favour one side can be swapped over.
- **Feet.** The left skate is always orange and the right one blue, on the skater, in the tracks on the floor, in the
  words and on the small map, which also shows how much weight each skate carries.
- **Lessons.** Five guided practices with a timer, a goal for each move and spoken reminders. The voice is
  AI-generated and recorded ahead of time, so it sounds the same on every device.
- It remembers your settings and finished lessons, in your own browser only.

Space plays and pauses, and the left and right arrows turn the skater, once the picture is selected.

It shows a simplified, average body, with the weight figures estimated from the pose. It does not replace
a teacher. Wear a helmet, wrist guards, knee pads and elbow pads.

## Working on it

```bash
npm install
npm test          # checks every move on both kinds of skate, and that every spoken line is recorded
npm start         # builds, then http://localhost:8438
```

- `src/moves.js`: every move, with its words and the curves the skates and body follow
- `src/motion.js`: turns those curves into a body at a moment in time
- `src/skeleton.js`: works out every joint from where the hips, hands and skates are
- `src/lessons.js`: the guided lessons
- `src/voice.js`: what the coach says and when; `tools/record-voice.mjs` records any new or changed lines
- `src/figure.js`, `src/stage.js`, `src/footmap.js`: how the skater, rink, tracks, camera and foot map look
- `src/main.js`, `src/page.html`: the lists, buttons and lesson timer

To add a move, add an entry to `src/moves.js`. Use `only` for a move that needs one kind of skate, and `inline` for words
that differ on inlines. A skate on the floor turns to point the way it rolls by itself. The test runs
the whole loop and fails if a skate slides sideways when it is not braking, the body is off balance over the skates, the
skates or shins pass through each other, or a joint jumps or bends the wrong way.

GitHub Pages serves the `main` branch as it is, so commit the built `index.html` and the `voice` folder too.
