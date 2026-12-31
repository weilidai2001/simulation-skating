// Records the coach's lines that have no recording yet, and removes recordings no longer used.
//
//   node tools/record-voice.mjs
//
// The narrator is the synthetic "storyteller" voice from the explainer-video skill (VoxCPM2). It runs on this computer,
// records three takes of each line, listens back with a speech recogniser and keeps the best. Needs that skill and ffmpeg.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { everyLine, clip } from '../src/voice.js';

const root = join(import.meta.dirname, '..'), work = process.env.VOICE_WORK || join(tmpdir(), 'skating-voice'), run = (c, a, o) => { const r = spawnSync(c, a, { stdio: 'inherit', ...o }); if (r.status) process.exit(r.status || 1); };
mkdirSync(join(root, 'voice'), { recursive: true }); mkdirSync(work, { recursive: true });
const lines = everyLine(), id = s => clip(s).slice(6, -4), todo = lines.filter(s => !existsSync(join(root, clip(s))));
for (const f of readdirSync(join(root, 'voice'))) if (!lines.some(s => clip(s) === 'voice/' + f)) rmSync(join(root, 'voice', f));
if (todo.length) {
  writeFileSync(join(work, 'script.json'), JSON.stringify({ title: 'Roller Skating Coach', voice: 'storyteller', lines: todo.map(text => ({ id: id(text), scene: 'x', text })) }));
  run('bash', [join(homedir(), '.claude/skills/explainer-video/scripts/voice.sh')], { cwd: work });
  for (const s of todo) run('ffmpeg', ['-v', 'error', '-y', '-i', join(work, 'vo', id(s) + '.wav'), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', join(root, clip(s))]);
}
console.log(`${lines.length} lines, ${todo.length} new`);
