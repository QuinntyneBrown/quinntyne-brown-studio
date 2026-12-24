#!/usr/bin/env node
/**
 * Quinntyne Brown Studio — Musical Bar-Grid Mixer & Broadcast Sound Designer
 *
 * Aligns scene transitions to the Port of Spain Soca track's BPM bar grid,
 * smoothly ducks the music bed (-16 dB under speech, -5 dB between lines & outro,
 * 3.0 s musical outro), layers synthesized camera-shutter / UI-click / swipe SFX,
 * masters stereo audio to -16 LUFS (two-pass loudnorm, zero clipping), and emits
 * `<filmDir>/<slug>.mp3` + `<filmDir>/timing.js` for the WebGPU stage runtime.
 *
 * Usage:
 *   node tools/video-audio/mix.mjs docs/video/00-studio-showcase
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const VIDEO_ROOT = path.join(REPO_ROOT, 'docs', 'video');
const CACHE_ROOT = path.join(VIDEO_ROOT, '.cache');
const SFX_CACHE_DIR = path.join(CACHE_ROOT, 'sfx');
const MUSIC_META_PATH = path.join(VIDEO_ROOT, 'assets', 'music', 'port-of-spain-soca.json');
const MUSIC_MP3_PATH = path.join(VIDEO_ROOT, 'assets', 'music', 'port-of-spain-soca.mp3');

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';
const SAMPLE_RATE = 48000;

/* --------------------------------------------------------------------------
   Pure Node.js Broadcast SFX Synthesizer (Zero External SFX Dependencies)
   -------------------------------------------------------------------------- */

function writeStereoWav(filePath, left, right, sampleRate = SAMPLE_RATE) {
  const numSamples = left.length;
  const dataSize = numSamples * 4; // 2 channels * 16-bit
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(filePath, buf);
}

function seededNoise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

function ensureSfxAssets() {
  fs.mkdirSync(SFX_CACHE_DIR, { recursive: true });
  const paths = {
    shutter: path.join(SFX_CACHE_DIR, 'shutter.wav'),
    swipe: path.join(SFX_CACHE_DIR, 'swipe.wav'),
    click: path.join(SFX_CACHE_DIR, 'click.wav'),
    iris: path.join(SFX_CACHE_DIR, 'iris.wav'),
  };

  // 1. Leica-inspired two-curtain mechanical camera shutter (145 ms)
  if (!fs.existsSync(paths.shutter)) {
    const n = Math.floor(SAMPLE_RATE * 0.145);
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    const rand = seededNoise(101);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE;
      const noise = rand();
      const hp = noise - prev * 0.85;
      prev = noise;
      const c1 = Math.exp(-t * 145) * (0.55 * hp + 0.35 * Math.sin(2 * Math.PI * 2400 * t));
      const t2 = t - 0.036;
      const c2 = t2 > 0 ? Math.exp(-t2 * 120) * (0.45 * hp + 0.3 * Math.sin(2 * Math.PI * 1850 * t2)) : 0;
      const body = Math.exp(-t * 55) * 0.22 * Math.sin(2 * Math.PI * 340 * t);
      const v = (c1 + c2 + body) * 0.52;
      L[i] = v * 0.96;
      R[i] = v * 1.04;
    }
    writeStereoWav(paths.shutter, L, R);
  }

  // 2. Smooth directional air-swipe whoosh (280 ms)
  if (!fs.existsSync(paths.swipe)) {
    const n = Math.floor(SAMPLE_RATE * 0.28);
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    const rand = seededNoise(202);
    let lp1 = 0;
    let lp2 = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const env = Math.sin(u * Math.PI) * Math.pow(1 - Math.abs(u - 0.45), 0.7);
      const alpha = 0.03 + 0.22 * Math.sin(u * Math.PI);
      const raw = rand();
      lp1 += alpha * (raw - lp1);
      lp2 += alpha * 0.6 * (lp1 - lp2);
      const bp = (lp1 - lp2) * env * 0.58;
      // Gentle L -> R stereo pan
      L[i] = bp * (1.15 - u * 0.6);
      R[i] = bp * (0.55 + u * 0.6);
    }
    writeStereoWav(paths.swipe, L, R);
  }

  // 3. Tactile UI click pop (48 ms)
  if (!fs.existsSync(paths.click)) {
    const n = Math.floor(SAMPLE_RATE * 0.048);
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE;
      const v =
        (Math.exp(-t * 210) * Math.sin(2 * Math.PI * 1350 * t) * 0.65 +
          Math.exp(-t * 360) * Math.sin(2 * Math.PI * 3100 * t) * 0.35) *
        0.48;
      L[i] = v;
      R[i] = v;
    }
    writeStereoWav(paths.click, L, R);
  }

  // 4. Optical iris aperture glide shimmer (320 ms)
  if (!fs.existsSync(paths.iris)) {
    const n = Math.floor(SAMPLE_RATE * 0.32);
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    const rand = seededNoise(303);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE;
      const u = i / n;
      const env = Math.sin(u * Math.PI);
      lp += 0.08 * (rand() - lp);
      const shimmer =
        0.18 * Math.sin(2 * Math.PI * (520 + u * 240) * t) +
        0.1 * Math.sin(2 * Math.PI * (1040 + u * 480) * t);
      const v = (lp * 0.35 + shimmer) * env * 0.38;
      L[i] = v;
      R[i] = v;
    }
    writeStereoWav(paths.iris, L, R);
  }

  return paths;
}

/* --------------------------------------------------------------------------
   Stage Metadata Inspection & Caption Chunking
   -------------------------------------------------------------------------- */

function inspectStageHtml(stagePath) {
  const map = new Map();
  if (!fs.existsSync(stagePath)) return map;
  const html = fs.readFileSync(stagePath, 'utf8');
  const sectionRegex = /<section\b([^>]*)>/gi;
  let m;
  while ((m = sectionRegex.exec(html)) !== null) {
    const attrs = m[1];
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    if (!id) continue;
    const transition = attrs.match(/\bdata-transition="([^"]+)"/)?.[1] || 'swipe-left';
    const clickRaw = attrs.match(/\bdata-click="([^"]+)"/)?.[1] || null;
    const clickAt = clickRaw ? Number(clickRaw.match(/@([\d.]+)/)?.[1] ?? NaN) : NaN;
    map.set(id, { transition, clickAt: Number.isFinite(clickAt) ? clickAt : null });
  }
  return map;
}

/** Splits a narration paragraph into broadcast-friendly caption chunks (~11-14 words each). */
function chunkCaption(text, startSec, endSec) {
  const clean = text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const words = clean.split(' ');
  if (words.length <= 15) {
    return [{ start: Number(startSec.toFixed(3)), end: Number(endSec.toFixed(3)), text: clean }];
  }

  // Split near sentence boundaries or balanced 12-word chunks
  const chunks = [];
  let buf = [];
  for (let i = 0; i < words.length; i++) {
    buf.push(words[i]);
    const endsSentence = /[.!?]$/.test(words[i]);
    const endsClause = /[,;:—]$/.test(words[i]);
    if (
      (endsSentence && buf.length >= 6) ||
      (endsClause && buf.length >= 10) ||
      buf.length >= 13 ||
      i === words.length - 1
    ) {
      chunks.push(buf.join(' '));
      buf = [];
    }
  }
  if (buf.length) chunks.push(buf.join(' '));

  const totalWords = chunks.reduce((a, c) => a + c.split(' ').length, 0);
  const span = Math.max(0.2, endSec - startSec);
  let cursor = startSec;
  return chunks.map((chunk, idx) => {
    const w = chunk.split(' ').length;
    const dur = idx === chunks.length - 1 ? endSec - cursor : (w / totalWords) * span;
    const rec = {
      start: Number(cursor.toFixed(3)),
      end: Number((cursor + dur).toFixed(3)),
      text: chunk,
    };
    cursor += dur;
    return rec;
  });
}

function snapUpToGrid(timeSec, gridSec, offsetSec = 0) {
  const rel = Math.max(0, timeSec - offsetSec);
  const steps = Math.ceil((rel - 1e-6) / gridSec);
  return Number((offsetSec + steps * gridSec).toFixed(3));
}

/* --------------------------------------------------------------------------
   Build Smooth Ducking Envelope Filter Expression
   -------------------------------------------------------------------------- */

function buildDuckVolumeExpr(speechWindows) {
  // Base music bed level between lines & outro: -5 dB (~0.5623)
  // Ducked music bed under narration speech: -16 dB (~0.1585)
  // Smooth 220 ms attack before speech starts, 380 ms release after speech ends.
  const hi = 0.5623;
  const lo = 0.1585;
  const atk = 0.22;
  const rel = 0.38;

  // Merge overlapping/adjacent speech windows (closer than 0.65s stay smoothly ducked)
  const merged = [];
  for (const w of speechWindows) {
    const s = Math.max(0, w.start - atk);
    const e = w.end + rel;
    if (merged.length > 0 && s <= merged[merged.length - 1].end + 0.15) {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, e);
    } else {
      merged.push({ start: s, end: e, speechStart: w.start, speechEnd: w.end });
    }
  }

  if (merged.length === 0) return String(hi);

  // Sum ducking depth terms across all merged windows: hi - (hi - lo) * max_window(env)
  // Since merged windows are disjoint, sum of envelopes equals max cleanly!
  const diff = (hi - lo).toFixed(4);
  const terms = merged.map((w) => {
    const s0 = w.start.toFixed(3);
    const s1 = (w.start + atk).toFixed(3);
    const e0 = (w.end - rel).toFixed(3);
    const e1 = w.end.toFixed(3);
    // Trapezoidal ramp: 0 -> 1 over [s0, s1], 1 over [s1, e0], 1 -> 0 over [e0, e1]
    return `(between(t,${s0},${s1})*(t-${s0})/${atk}+between(t,${s1},${e0})+between(t,${e0},${e1})*(${e1}-t)/${rel})`;
  });

  return `max(${lo.toFixed(4)},${hi.toFixed(4)}-${diff}*min(1,${terms.join('+')}))`;
}

function main() {
  const filmDirArg = process.argv[2];
  if (!filmDirArg) {
    console.error('Usage: node tools/video-audio/mix.mjs <docs/video/NN-slug>');
    process.exit(1);
  }

  const filmDir = path.resolve(filmDirArg);
  const slug = path.basename(filmDir);
  const filmCacheDir = path.join(CACHE_ROOT, slug);
  const takesPath = path.join(filmCacheDir, 'takes.json');
  if (!fs.existsSync(takesPath)) {
    throw new Error(`Missing takes.json at ${takesPath}. Run tools/video-audio/voice.mjs first.`);
  }
  if (!fs.existsSync(MUSIC_META_PATH) || !fs.existsSync(MUSIC_MP3_PATH)) {
    throw new Error(`Missing Soca music asset at ${MUSIC_MP3_PATH}`);
  }

  const takes = JSON.parse(fs.readFileSync(takesPath, 'utf8'));
  const music = JSON.parse(fs.readFileSync(MUSIC_META_PATH, 'utf8'));
  const stageMeta = inspectStageHtml(path.join(filmDir, 'stage.html'));
  const sfxFiles = ensureSfxAssets();

  const beatSec = music.beatSec || 60 / music.bpm;
  const barSec = music.barSec || beatSec * (music.beatsPerBar || 4);
  const beatOffset = music.beatOffsetSec || 0;
  // Snap scene boundaries to the musical beat grid (0.5s @ 120 BPM) for crisp rhythmic energy
  const transitionGrid = beatSec;

  const sceneTimings = [];
  const speechEvents = [];
  const captions = [];
  const sfxEvents = [];

  let cursor = 0;

  for (let sIdx = 0; sIdx < takes.scenes.length; sIdx++) {
    const scene = takes.scenes[sIdx];
    const meta = stageMeta.get(scene.id) || { transition: sIdx === 0 ? 'iris' : 'swipe-left', clickAt: null };

    // Scene 0 starts at 0.000; subsequent scenes snap cleanly to the BPM beat grid
    const sceneStart = sIdx === 0 ? 0 : snapUpToGrid(cursor + 0.22, transitionGrid, beatOffset);

    if (sIdx === 0) {
      // Subtle opening iris shimmer on frame 0
      sfxEvents.push({ type: 'iris', time: 0.12, gain: 0.28 });
    } else {
      const sfxKind =
        meta.transition === 'shutter' ? 'shutter' : meta.transition === 'iris' ? 'iris' : 'swipe';
      sfxEvents.push({ type: sfxKind, time: Math.max(0, sceneStart - 0.04), gain: 0.34 });
    }

    // Lead-in breathing room on the beat so visuals settle before speech enters
    let inner = sceneStart + (sIdx === 0 ? beatSec * 0.8 : beatSec * 0.45);

    for (const item of scene.items) {
      if (item.type === 'pause') {
        inner += item.seconds;
        continue;
      }
      const start = Number(inner.toFixed(3));
      const end = Number((start + item.durationSec).toFixed(3));
      speechEvents.push({
        sceneId: scene.id,
        wavPath: item.wavPath,
        start,
        end,
        text: item.text,
      });
      captions.push(...chunkCaption(item.text, start, end));
      inner = end + 0.34;
    }

    // Ensure every scene has a pleasing minimum length of at least 2 bars (4.0s at 120 BPM)
    const minEnd = sceneStart + barSec * 2;
    const rawEnd = Math.max(minEnd, inner + 0.25);

    sceneTimings.push({
      id: scene.id,
      chapter: scene.chapter,
      transition: meta.transition,
      start: Number(sceneStart.toFixed(3)),
      end: Number(rawEnd.toFixed(3)),
      clickAt: meta.clickAt,
    });
    cursor = rawEnd;
  }

  // Close previous scene cleanly at next scene's exact beat-aligned start
  for (let i = 0; i < sceneTimings.length - 1; i++) {
    sceneTimings[i].end = sceneTimings[i + 1].start;
  }

  // Final scene extends for a 3.0s musical outro snapped to the next full bar
  const lastSpeechEnd = speechEvents.length ? speechEvents[speechEvents.length - 1].end : cursor;
  const totalDuration = snapUpToGrid(Math.max(cursor, lastSpeechEnd + 3.0), barSec, beatOffset);
  if (sceneTimings.length > 0) {
    sceneTimings[sceneTimings.length - 1].end = totalDuration;
  }

  // Place tactile UI click SFX at the exact moment each scene's cursor clicks
  for (const sc of sceneTimings) {
    if (sc.clickAt !== null) {
      const clickTime = sc.start + (sc.end - sc.start) * sc.clickAt;
      sfxEvents.push({ type: 'click', time: Number(clickTime.toFixed(3)), gain: 0.42 });
    }
  }

  // Build ffmpeg inputs: [0] looped music bed, [1..N] speech takes, [N+1..M] SFX events
  const args = ['-y', '-v', 'error', '-stream_loop', '-1', '-i', MUSIC_MP3_PATH];
  for (const sp of speechEvents) {
    args.push('-i', sp.wavPath);
  }
  for (const fx of sfxEvents) {
    args.push('-i', sfxFiles[fx.type]);
  }

  const duckExpr = buildDuckVolumeExpr(speechEvents);
  const fadeOutStart = Math.max(0, totalDuration - 2.4).toFixed(3);
  const filters = [];

  // Music bed: trim, smooth fade-in, dynamic ducking, smooth musical outro fade-out
  filters.push(
    `[0:a]atrim=0:${totalDuration.toFixed(3)},asetpts=PTS-STARTPTS,aresample=${SAMPLE_RATE},aformat=channel_layouts=stereo,` +
      `volume='${duckExpr}':eval=frame,` +
      `afade=t=in:st=0:d=0.65,afade=t=out:st=${fadeOutStart}:d=2.4[bed]`
  );

  // Narration speech stems delayed to exact millisecond placements
  const mixInputs = ['[bed]'];
  speechEvents.forEach((sp, idx) => {
    const inputIdx = 1 + idx;
    const ms = Math.round(sp.start * 1000);
    filters.push(
      `[${inputIdx}:a]aresample=${SAMPLE_RATE},aformat=channel_layouts=stereo,volume=1.18,adelay=${ms}|${ms}[v${idx}]`
    );
    mixInputs.push(`[v${idx}]`);
  });

  // Sound-design SFX stems
  sfxEvents.forEach((fx, idx) => {
    const inputIdx = 1 + speechEvents.length + idx;
    const ms = Math.round(fx.time * 1000);
    filters.push(
      `[${inputIdx}:a]aresample=${SAMPLE_RATE},aformat=channel_layouts=stereo,volume=${fx.gain.toFixed(2)},adelay=${ms}|${ms}[fx${idx}]`
    );
    mixInputs.push(`[fx${idx}]`);
  });

  // Combine stems without auto-attenuating (normalize=0) + gentle safety limiter before loudnorm
  filters.push(
    `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0:normalize=0,` +
      `alimiter=limit=0.95:attack=3:release=40[premaster]`
  );

  const filterGraph = filters.join(';');
  const filterScriptPath = path.join(filmCacheDir, 'mix-filtergraph.txt');
  fs.writeFileSync(filterScriptPath, filters.join(';\n') + '\n');

  const premasterWav = path.join(filmCacheDir, 'premaster.wav');
  const filterArgs =
    filterGraph.length < 24000
      ? ['-filter_complex', filterGraph]
      : ['-/filter_complex', filterScriptPath];
  execFileSync(FFMPEG, [
    ...args,
    ...filterArgs,
    '-map',
    '[premaster]',
    '-t',
    totalDuration.toFixed(3),
    '-ar',
    String(SAMPLE_RATE),
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    premasterWav,
  ]);

  const masterWav = path.join(filmCacheDir, 'master.wav');
  const outMp3 = path.join(filmDir, `${slug}.mp3`);

  // Two-pass broadcast EBU R128 loudness normalization to -16 LUFS, True Peak -1.5 dBTP
  const loudnormFilter = measureTwoPassLoudnorm(premasterWav) || 'loudnorm=I=-16:TP=-1.5:LRA=11';

  execFileSync(FFMPEG, [
    '-y',
    '-v',
    'error',
    '-i',
    premasterWav,
    '-af',
    loudnormFilter,
    '-ar',
    String(SAMPLE_RATE),
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    masterWav,
  ]);

  execFileSync(FFMPEG, [
    '-y',
    '-v',
    'error',
    '-i',
    masterWav,
    '-c:a',
    'libmp3lame',
    '-b:a',
    '192k',
    '-ar',
    String(SAMPLE_RATE),
    '-ac',
    '2',
    '-metadata',
    `title=${takes.title}`,
    '-metadata',
    'artist=Quinntyne Brown Studio',
    outMp3,
  ]);

  // Build bar grid markers for timing.js
  const bars = [];
  const barCount = Math.ceil(totalDuration / barSec);
  for (let b = 0; b <= barCount; b++) {
    bars.push(Number((beatOffset + b * barSec).toFixed(3)));
  }

  const timing = {
    slug,
    title: takes.title,
    bpm: music.bpm,
    beatsPerBar: music.beatsPerBar,
    beatSec,
    barSec,
    beatOffsetSec: beatOffset,
    duration: totalDuration,
    music: {
      title: music.title,
      artist: music.artist,
      license: music.license,
    },
    scenes: sceneTimings.map(({ clickAt, ...rest }) => rest),
    captions,
    sfx: sfxEvents,
    bars,
  };

  const timingJsPath = path.join(filmDir, 'timing.js');
  fs.writeFileSync(
    timingJsPath,
    `/* Auto-generated by tools/video-audio/mix.mjs — bar-grid synced to ${music.bpm} BPM. */\nwindow.VIDEO_TIMING = ${JSON.stringify(timing, null, 2)};\n`
  );
  fs.writeFileSync(path.join(filmCacheDir, 'timing.json'), JSON.stringify(timing, null, 2) + '\n');

  const finalDur = Number(
    execFileSync(
      FFPROBE,
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', outMp3],
      { encoding: 'utf8' }
    ).trim()
  );

  console.log(`[mix] Mixed ${slug}: ${finalDur.toFixed(2)}s (${barCount} bars @ ${music.bpm} BPM, -16 LUFS)`);
  for (const sc of timing.scenes) {
    console.log(`  scene "${sc.id}" (${sc.chapter}): ${sc.start.toFixed(2)}s -> ${sc.end.toFixed(2)}s [${sc.transition}]`);
  }
  console.log(`[mix] Wrote ${path.relative(REPO_ROOT, outMp3)} and ${path.relative(REPO_ROOT, timingJsPath)}`);
}

function measureTwoPassLoudnorm(wavPath) {
  try {
    const res = spawnSync(
      FFMPEG,
      [
        '-hide_banner',
        '-i',
        wavPath,
        '-af',
        'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json',
        '-f',
        'null',
        '-',
      ],
      { encoding: 'utf8' }
    );
    const text = (res.stderr || '') + '\n' + (res.stdout || '');
    const m = text.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
    if (!m) return null;
    const s = JSON.parse(m[0]);
    if (!Number.isFinite(Number(s.input_i))) return null;
    return (
      `loudnorm=I=-16:TP=-1.5:LRA=11:` +
      `measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:` +
      `measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true`
    );
  } catch {
    return null;
  }
}

main();
