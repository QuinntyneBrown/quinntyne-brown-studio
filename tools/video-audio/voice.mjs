#!/usr/bin/env node
/**
 * Quinntyne Brown Studio — Hugging Face Kokoro-82M Narration Synthesizer
 *
 * Synthesizes per-paragraph narration WAVs from `<filmDir>/script.md` using the
 * free Hugging Face Kokoro-82M Gradio API (`nymbo-kokoro-tts.hf.space`, voice `af_heart`),
 * with pronunciation lexicon replacements, SHA-256 take caching, automatic exponential
 * backoff retries, and a resilient fallback chain so downstream journey jobs never stall.
 *
 * Usage:
 *   node tools/video-audio/voice.mjs docs/video/00-studio-showcase
 *   node tools/video-audio/voice.mjs docs/video/00-studio-showcase --dry-run
 *   node tools/video-audio/voice.mjs --say "Quinntyne Brown Studio uses MediatR and EF Core." --out docs/video/.cache/test.wav
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const VIDEO_ROOT = path.join(REPO_ROOT, 'docs', 'video');
const CACHE_ROOT = path.join(VIDEO_ROOT, '.cache');
const VOICE_CACHE_DIR = path.join(CACHE_ROOT, 'voice');
const PRONUNCIATIONS_PATH = path.join(VIDEO_ROOT, 'assets', 'pronunciations.json');

const PRIMARY_HF_URL =
  process.env.HF_TTS_URL || 'https://nymbo-kokoro-tts.hf.space/gradio_api/call/generate_speech';
const FALLBACK_HF_URL =
  process.env.HF_TTS_FALLBACK_URL || 'https://remsky-kokoro-tts-zero.hf.space/gradio_api/call/generate_speech_from_ui';

const DEFAULT_VOICE = process.env.QBS_TTS_VOICE || 'af_heart';
const DEFAULT_SPEED = Number(process.env.QBS_TTS_SPEED || '0.98');
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'scene';
}

export function loadPronunciations() {
  if (!fs.existsSync(PRONUNCIATIONS_PATH)) return {};
  const raw = JSON.parse(fs.readFileSync(PRONUNCIATIONS_PATH, 'utf8'));
  return raw.replacements || {};
}

export function applyPronunciations(text, replacements = loadPronunciations()) {
  // Strip inline markdown formatting (`code`, **bold**, *italic*) while keeping clean words
  let out = text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  const keys = Object.keys(replacements).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isWord = /^[A-Za-z0-9]/.test(key) && /[A-Za-z0-9]$/.test(key);
    const pattern = isWord ? new RegExp(`\\b${escaped}\\b`, 'g') : new RegExp(escaped, 'g');
    out = out.replace(pattern, replacements[key]);
  }
  return out;
}

/**
 * Parses `script.md` into structured chapters (scenes) and spoken takes.
 *
 * Format:
 *   # NN · Film Title
 *   ## Chapter Name {#optional-scene-id}
 *   Plain paragraph spoken by narrator.
 *   [pause 1.5s]
 */
export function parseScript(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let title = 'Quinntyne Brown Studio';
  const scenes = [];
  let current = null;
  let paraBuf = [];

  function flushParagraph() {
    const joined = paraBuf.join(' ').trim();
    paraBuf = [];
    if (!joined) return;
    if (!current) {
      current = { id: 'opening', chapter: 'Opening', items: [] };
      scenes.push(current);
    }
    current.items.push({ type: 'speech', text: joined });
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();

    // Skip HTML comments
    if (line.startsWith('<!--') && line.endsWith('-->')) {
      continue;
    }

    if (line.startsWith('# ') && !line.startsWith('## ')) {
      flushParagraph();
      title = line.slice(2).trim();
      continue;
    }

    if (line.startsWith('## ')) {
      flushParagraph();
      const heading = line.slice(3).trim();
      const idMatch = heading.match(/\{#([a-zA-Z0-9_-]+)\}\s*$/);
      const chapter = idMatch ? heading.slice(0, idMatch.index).trim() : heading;
      const id = idMatch ? idMatch[1] : slugify(chapter);
      current = { id, chapter, items: [] };
      scenes.push(current);
      continue;
    }

    const pauseMatch = line.match(/^\[pause\s+([\d.]+)s?\]$/i);
    if (pauseMatch) {
      flushParagraph();
      if (!current) {
        current = { id: 'opening', chapter: 'Opening', items: [] };
        scenes.push(current);
      }
      current.items.push({ type: 'pause', seconds: Number(pauseMatch[1]) });
      continue;
    }

    if (line === '') {
      flushParagraph();
      continue;
    }

    const bullet = line.startsWith('- ') ? line.slice(2).trim() : line;
    paraBuf.push(bullet);
  }
  flushParagraph();

  return { title, scenes };
}

function buildAuthHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_HUB_TOKEN;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Downloads audio from a Gradio FileData URL (supports both HLS `.m3u8` streams and direct `.wav`/`.mp3`/`.aac` files).
 */
async function downloadGradioAudio(audioUrl, tempRawPath, headers) {
  const fetchHeaders = {};
  if (headers.Authorization) fetchHeaders.Authorization = headers.Authorization;

  const res = await fetch(audioUrl, { headers: fetchHeaders });
  if (!res.ok) throw new Error(`Audio download HTTP ${res.status} from ${audioUrl}`);

  if (audioUrl.includes('.m3u8')) {
    const playlist = await res.text();
    const segmentLines = playlist
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    if (segmentLines.length === 0) {
      throw new Error(`Empty HLS playlist returned from ${audioUrl}`);
    }
    const buffers = [];
    for (const seg of segmentLines) {
      const segUrl = new URL(seg, audioUrl).toString();
      const segRes = await fetch(segUrl, { headers: fetchHeaders });
      if (!segRes.ok) throw new Error(`HLS segment HTTP ${segRes.status} from ${segUrl}`);
      buffers.push(Buffer.from(await segRes.arrayBuffer()));
    }
    fs.writeFileSync(tempRawPath, Buffer.concat(buffers));
    return;
  }

  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 256) throw new Error(`Downloaded audio too small (${buf.length} bytes)`);
  fs.writeFileSync(tempRawPath, buf);
}

/**
 * Calls a Gradio v5 `/gradio_api/call/<fn>` endpoint via POST + SSE stream.
 */
async function callGradioSpace(endpointUrl, payloadData, tempRawPath) {
  const headers = buildAuthHeaders();
  const postRes = await fetch(endpointUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({ data: payloadData }),
    signal: AbortSignal.timeout(45000),
  });
  if (!postRes.ok) {
    const body = await postRes.text().catch(() => '');
    throw new Error(`Gradio POST HTTP ${postRes.status}: ${body.slice(0, 200)}`);
  }
  const { event_id: eventId } = await postRes.json();
  if (!eventId) throw new Error('Gradio POST did not return an event_id');

  const sseRes = await fetch(`${endpointUrl}/${eventId}`, {
    headers: headers.Authorization ? { Authorization: headers.Authorization } : {},
    signal: AbortSignal.timeout(90000),
  });
  if (!sseRes.ok) {
    throw new Error(`Gradio SSE HTTP ${sseRes.status}`);
  }
  const sseText = await sseRes.text();

  // Check for explicit Gradio error event
  if (/event:\s*error/i.test(sseText)) {
    const errLine = sseText.split('\n').find((l) => l.startsWith('data:')) || sseText;
    throw new Error(`Gradio Space error: ${errLine.slice(0, 240)}`);
  }

  // Extract the final `data:` payload following `event: complete` (or last url match)
  const blocks = sseText.split(/\n\n+/);
  let audioUrl = null;
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i];
    if (!b.includes('data:')) continue;
    const dataLine = b
      .split('\n')
      .find((l) => l.startsWith('data:'));
    if (!dataLine) continue;
    try {
      const parsed = JSON.parse(dataLine.slice(5).trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && typeof item === 'object' && typeof item.url === 'string') {
          audioUrl = item.url;
          break;
        }
      }
      if (audioUrl) break;
    } catch {
      // Fallback regex if partial line
      const m = dataLine.match(/"url"\s*:\s*"([^"]+)"/);
      if (m) {
        audioUrl = m[1];
        break;
      }
    }
  }

  if (!audioUrl) {
    throw new Error(`No audio URL found in Gradio SSE response: ${sseText.slice(0, 240)}`);
  }

  await downloadGradioAudio(audioUrl, tempRawPath, headers);
}

/**
 * Fallback: Local Kokoro ONNX (if installed) or edge-tts CLI (if installed).
 */
function synthesizeLocalFallback(spokenText, tempRawPath, voice) {
  const python = process.env.PYTHON || 'python';

  // Try local kokoro_onnx first if installed
  try {
    const check = execFileSync(python, ['-c', 'import kokoro_onnx; print("ok")'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (check === 'ok') {
      const pyCode = `
import os, sys, soundfile as sf
from kokoro_onnx import Kokoro
model = os.environ.get("KOKORO_ONNX_MODEL", "kokoro-v1.0.onnx")
voices = os.environ.get("KOKORO_ONNX_VOICES", "voices-v1.0.bin")
k = Kokoro(model, voices)
samples, sr = k.create(sys.argv[1], voice=sys.argv[2], speed=float(sys.argv[3]), lang="en-us")
sf.write(sys.argv[4], samples, sr)
`;
      execFileSync(python, ['-c', pyCode, spokenText, voice, String(DEFAULT_SPEED), tempRawPath], {
        stdio: 'inherit',
      });
      return 'kokoro-onnx';
    }
  } catch {
    // Not available
  }

  // Try edge-tts as resilient fallback
  try {
    const edgeVoice = process.env.EDGE_VOICE || 'en-US-AvaMultilingualNeural';
    execFileSync(
      python,
      ['-m', 'edge_tts', '--voice', edgeVoice, '--text', spokenText, '--write-media', tempRawPath],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
    return `edge-tts:${edgeVoice}`;
  } catch (err) {
    throw new Error(`No local fallback TTS succeeded (kokoro-onnx / edge-tts unavailable): ${err.message}`);
  }
}

function normalizeToWav(inputPath, outputWavPath) {
  // Trim ONLY leading and trailing silence using reverse-trim-reverse so natural mid-sentence pauses are preserved.
  execFileSync(FFMPEG, [
    '-y',
    '-v',
    'error',
    '-i',
    inputPath,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-af',
    'highpass=f=75,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-48dB,areverse,apad=pad_dur=0.05',
    '-c:a',
    'pcm_s16le',
    outputWavPath,
  ]);
}

export function probeDurationSec(filePath) {
  const out = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return Number(out);
}

async function withRetries(fn, label, attempts = 3) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts) {
        const waitMs = 1500 * Math.pow(2, i - 1);
        console.warn(`[voice] ${label} attempt ${i} failed (${err.message}); retrying in ${waitMs}ms...`);
        await sleep(waitMs);
      }
    }
  }
  throw lastErr;
}

export async function synthesizeTake(spokenText, { voice = DEFAULT_VOICE, speed = DEFAULT_SPEED, engine = 'auto' } = {}) {
  fs.mkdirSync(VOICE_CACHE_DIR, { recursive: true });
  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ v: 2, voice, speed, spokenText }))
    .digest('hex')
    .slice(0, 24);
  const cachedWav = path.join(VOICE_CACHE_DIR, `${hash}.wav`);

  if (fs.existsSync(cachedWav) && fs.statSync(cachedWav).size > 4096) {
    return {
      wavPath: cachedWav,
      durationSec: probeDurationSec(cachedWav),
      provider: 'cache',
      hash,
    };
  }

  const tempRaw = path.join(VOICE_CACHE_DIR, `${hash}.raw.audio`);
  let provider = '';

  try {
    if (engine === 'auto' || engine === 'hf') {
      try {
        await withRetries(
          () => callGradioSpace(PRIMARY_HF_URL, [spokenText, speed, voice], tempRaw),
          'hf:nymbo-kokoro-tts',
          3
        );
        provider = `hf:nymbo-kokoro-tts:${voice}`;
      } catch (primaryErr) {
        console.warn(`[voice] Primary HF Space failed: ${primaryErr.message}`);
        try {
          await withRetries(
            () => callGradioSpace(FALLBACK_HF_URL, [spokenText, [voice], speed], tempRaw),
            'hf:fallback-kokoro',
            2
          );
          provider = `hf:fallback-kokoro:${voice}`;
        } catch (fallbackErr) {
          console.warn(`[voice] Secondary HF Space failed: ${fallbackErr.message}`);
          if (engine === 'hf') throw fallbackErr;
          provider = synthesizeLocalFallback(spokenText, tempRaw, voice);
        }
      }
    } else {
      provider = synthesizeLocalFallback(spokenText, tempRaw, voice);
    }

    normalizeToWav(tempRaw, cachedWav);
  } finally {
    if (fs.existsSync(tempRaw)) fs.unlinkSync(tempRaw);
  }

  return {
    wavPath: cachedWav,
    durationSec: probeDurationSec(cachedWav),
    provider,
    hash,
  };
}

function parseArgs(argv) {
  const opts = {
    filmDir: null,
    dryRun: false,
    say: null,
    out: null,
    voice: DEFAULT_VOICE,
    speed: DEFAULT_SPEED,
    engine: 'auto',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--say') opts.say = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--voice') opts.voice = argv[++i];
    else if (a === '--speed') opts.speed = Number(argv[++i]);
    else if (a === '--engine') opts.engine = argv[++i];
    else if (!a.startsWith('-')) opts.filmDir = a;
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const pronunciations = loadPronunciations();

  if (opts.say) {
    const spoken = applyPronunciations(opts.say, pronunciations);
    console.log(`[voice] Input : ${opts.say}`);
    console.log(`[voice] Spoken: ${spoken}`);
    if (opts.dryRun) return;
    const res = await synthesizeTake(spoken, opts);
    if (opts.out) {
      fs.mkdirSync(path.dirname(opts.out), { recursive: true });
      fs.copyFileSync(res.wavPath, opts.out);
    }
    console.log(`[voice] Synthesized (${res.provider}): ${res.durationSec.toFixed(2)}s -> ${opts.out || res.wavPath}`);
    return;
  }

  if (!opts.filmDir) {
    console.error('Usage: node tools/video-audio/voice.mjs <docs/video/NN-slug> [--dry-run] [--voice af_heart] [--speed 0.98]');
    process.exit(1);
  }

  const filmDir = path.resolve(opts.filmDir);
  const slug = path.basename(filmDir);
  const scriptPath = path.join(filmDir, 'script.md');
  if (!fs.existsSync(scriptPath)) {
    throw new Error(`Missing script.md at ${scriptPath}`);
  }

  const parsed = parseScript(fs.readFileSync(scriptPath, 'utf8'));
  const totalWords = parsed.scenes
    .flatMap((s) => s.items)
    .filter((i) => i.type === 'speech')
    .reduce((acc, i) => acc + i.text.split(/\s+/).filter(Boolean).length, 0);
  const estSpeechSec = totalWords / 2.45;

  console.log(`[voice] Film: ${parsed.title} (${slug})`);
  console.log(`[voice] Scenes: ${parsed.scenes.length} | Words: ${totalWords} | Est. speech: ~${estSpeechSec.toFixed(1)}s`);

  const filmCacheDir = path.join(CACHE_ROOT, slug);
  fs.mkdirSync(filmCacheDir, { recursive: true });

  const manifest = {
    slug,
    title: parsed.title,
    voice: opts.voice,
    speed: opts.speed,
    generatedAt: new Date().toISOString(),
    scenes: [],
  };

  let takeIdx = 0;
  for (const scene of parsed.scenes) {
    const outScene = { id: scene.id, chapter: scene.chapter, items: [] };
    for (const item of scene.items) {
      if (item.type === 'pause') {
        outScene.items.push(item);
        continue;
      }
      takeIdx++;
      const spokenText = applyPronunciations(item.text, pronunciations);
      if (opts.dryRun) {
        console.log(`  [${String(takeIdx).padStart(2, '0')}] (${scene.id}) ${spokenText}`);
        outScene.items.push({
          type: 'speech',
          text: item.text,
          spokenText,
          durationSec: Number((item.text.split(/\s+/).length / 2.45).toFixed(3)),
          provider: 'dry-run',
        });
      } else {
        const res = await synthesizeTake(spokenText, opts);
        console.log(
          `  [${String(takeIdx).padStart(2, '0')}] (${scene.id}) ${res.durationSec.toFixed(2)}s [${res.provider}] ${item.text.slice(0, 64)}...`
        );
        outScene.items.push({
          type: 'speech',
          text: item.text,
          spokenText,
          wavPath: res.wavPath,
          durationSec: Number(res.durationSec.toFixed(3)),
          provider: res.provider,
          hash: res.hash,
        });
      }
    }
    manifest.scenes.push(outScene);
  }

  if (!opts.dryRun) {
    const outPath = path.join(filmCacheDir, 'takes.json');
    fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`[voice] Saved takes manifest -> ${path.relative(REPO_ROOT, outPath)}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('[voice] ERROR:', err.message);
    process.exit(1);
  });
}
