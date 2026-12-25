#!/usr/bin/env node
/**
 * Runs journey films through the whole pipeline: capture, narrate, mix, check, render.
 *
 *   node tools/video-build/journeys.mjs                 every journey, 01-31
 *   node tools/video-build/journeys.mjs 3 17-19         a selection
 *   node tools/video-build/journeys.mjs 5 --until check stop after the QA key frames
 *   node tools/video-build/journeys.mjs --from render --jobs 4
 *
 * Capture and narration run one film at a time (one API stack, one shared speech service); the
 * other stages run `--jobs` films at once. A film that fails is reported and the rest continue.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const videos = path.join(root, 'docs', 'video');
const STAGES = {
  capture: ['tools/video-record/capture.mjs'],
  voice: ['tools/video-audio/voice.mjs'],
  mix: ['tools/video-audio/mix.mjs'],
  check: ['tools/video-build/build.mjs', '--check'],
  render: ['tools/video-build/build.mjs'],
};
const SERIAL = new Set(['capture', 'voice']);

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const names = Object.keys(STAGES);
const from = names.indexOf(option('--from', 'capture'));
const until = names.indexOf(option('--until', 'render'));
const jobs = Number(option('--jobs', '3'));
if (from < 0 || until < from || !(jobs > 0)) throw new Error(`Stages, in order: ${names.join(', ')}.`);

const wanted = args.flatMap((arg) => {
  const [first, last = first] = arg.split('-').map(Number);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
});
let films = fs
  .readdirSync(videos)
  .filter((name) => /^\d\d-/.test(name) && !name.startsWith('00-'))
  .filter((name) => !wanted.length || wanted.includes(Number(name.slice(0, 2))));

const execute = (stage, film) =>
  new Promise((done) => {
    const [script, ...flags] = STAGES[stage];
    const child = spawn(process.execPath, [script, `docs/video/${film}`, ...flags], { cwd: root });
    let output = '';
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    child.on('close', (code) => done({ code, output }));
  });

const failures = [];
for (const stage of names.slice(from, until + 1)) {
  const queue = [...films];
  const passed = [];
  const work = async () => {
    for (let film = queue.shift(); film; film = queue.shift()) {
      const { code, output } = await execute(stage, film);
      const lines = output.split(/[\r\n]+/).filter(Boolean);
      const warned = lines.filter((line) => /fallback|failed|errors:|edge-tts/i.test(line));
      if (code === 0) passed.push(film);
      else failures.push(`${stage} ${film}`);
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${stage} ${film}${code ? `\n${lines.slice(-6).join('\n')}` : warned.length ? `\n${warned.join('\n')}` : ''}`);
    }
  };
  await Promise.all(Array.from({ length: SERIAL.has(stage) ? 1 : jobs }, work));
  films = films.filter((film) => passed.includes(film));
}
console.log(failures.length ? `\n${failures.length} failed: ${failures.join(', ')}` : `\nAll ${films.length} films done.`);
process.exitCode = failures.length ? 1 : 0;
