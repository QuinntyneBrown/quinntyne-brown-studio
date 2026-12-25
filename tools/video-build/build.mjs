#!/usr/bin/env node
/**
 * Quinntyne Brown Studio — Deterministic 1080p @ 30fps Broadcast Video Builder
 *
 * Serves `docs/video/` over a local HTTP server, drives `stage.html` via headless
 * Chromium (Playwright when installed, or native Chrome DevTools Protocol over
 * Node 24 WebSocket as zero-dependency fallback), seeks exact film times with
 * `await window.render(t)`, pipes frames to `ffmpeg`, muxes the mastered audio,
 * and enforces the `<= 15 MiB` artifact size cap.
 *
 * Usage:
 *   node tools/video-build/build.mjs docs/video/00-studio-showcase --check
 *   node tools/video-build/build.mjs docs/video/00-studio-showcase
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const VIDEO_ROOT = path.join(REPO_ROOT, 'docs', 'video');
const CACHE_ROOT = path.join(VIDEO_ROOT, '.cache');
const E2E_DIR = path.join(REPO_ROOT, 'e2e');

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';
const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;
const MAX_SIZE_BYTES = 15 * 1024 * 1024; // <= 15 MiB (safely under Tutti's 16 MiB cap)

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

/* --------------------------------------------------------------------------
   Static Local Server for docs/video/ (Clean ES Modules + Fonts + WebGPU)
   -------------------------------------------------------------------------- */

function startVideoStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeRel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
      const filePath = path.join(rootDir, safeRel);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        origin: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

/* --------------------------------------------------------------------------
   Headless Chromium Driver (Playwright if installed, else Zero-Dep Native CDP)
   -------------------------------------------------------------------------- */

function findSystemChromium() {
  const envPath = process.env.CHROME_PATH || process.env.EDGE_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const candidates = [];
  if (process.platform === 'win32') {
    const pf = process.env.ProgramFiles || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const localApp = process.env.LOCALAPPDATA || '';
    candidates.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    );
    // Also probe cached Playwright Chromium installs
    const pwDir = path.join(localApp, 'ms-playwright');
    if (fs.existsSync(pwDir)) {
      const dirs = fs
        .readdirSync(pwDir)
        .filter((d) => /^chromium-\d+$/.test(d))
        .sort()
        .reverse();
      for (const d of dirs) {
        candidates.push(path.join(pwDir, d, 'chrome-win', 'chrome.exe'));
        candidates.push(path.join(pwDir, d, 'chrome-win64', 'chrome.exe'));
      }
    }
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
    );
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  }

  return candidates.find((p) => fs.existsSync(p)) || null;
}

const CHROMIUM_ARGS = [
  '--headless=new',
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--enable-unsafe-webgpu',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--hide-scrollbars',
  '--mute-audio',
  '--autoplay-policy=no-user-gesture-required',
  `--window-size=${WIDTH},${HEIGHT}`,
];

async function openStageDriver(stageUrl) {
  // Try Playwright first if present in e2e/node_modules
  const pwCandidates = [
    path.join(E2E_DIR, 'node_modules', 'playwright'),
    path.join(E2E_DIR, 'node_modules', '@playwright', 'test'),
  ];
  for (const c of pwCandidates) {
    if (fs.existsSync(c)) {
      const req = createRequire(import.meta.url);
      const pw = req(c);
      // CHROME_PATH, or system Chrome when this Playwright's own Chromium is not downloaded.
      const system = process.env.CHROME_PATH || !fs.existsSync(pw.chromium.executablePath());
      const browser = await pw.chromium.launch({
        headless: true,
        args: CHROMIUM_ARGS,
        ...(system ? { executablePath: findSystemChromium() ?? undefined } : {}),
      });
      const context = await browser.newContext({
        viewport: { width: WIDTH, height: HEIGHT },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      await page.goto(stageUrl, { waitUntil: 'networkidle' });
      const ready = await page.evaluate(() => window.__STAGE_READY);
      const cdp = await context.newCDPSession(page);
      return {
        mode: 'playwright',
        ready,
        errors,
        evaluate: (expr) => page.evaluate(expr),
        renderFrame: (t) => page.evaluate((sec) => window.render(sec), t),
        capturePngBuffer: async () => {
          const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
          return Buffer.from(data, 'base64');
        },
        captureJpegBuffer: async (quality = 94) => {
          const { data } = await cdp.send('Page.captureScreenshot', {
            format: 'jpeg',
            quality,
            fromSurface: true,
          });
          return Buffer.from(data, 'base64');
        },
        close: async () => {
          await browser.close();
        },
      };
    }
  }

  // Zero-dependency direct Chrome DevTools Protocol driver over Node 24 WebSocket
  const chromeExe = findSystemChromium();
  if (!chromeExe) {
    throw new Error('Could not locate Chrome, Edge, or Playwright Chromium. Set CHROME_PATH or run npm ci in e2e/.');
  }

  const userDataDir = path.join(CACHE_ROOT, `chrome-profile-${process.pid}`);
  fs.mkdirSync(userDataDir, { recursive: true });
  const debugPort = 9222 + (process.pid % 400);

  const proc = spawn(
    chromeExe,
    [
      ...CHROMIUM_ARGS,
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  // Wait for CDP endpoint
  let targetWs = null;
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const pageTarget = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (pageTarget) {
        targetWs = pageTarget.webSocketDebuggerUrl;
        break;
      }
    } catch {
      // Wait for startup
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!targetWs) {
    proc.kill();
    throw new Error('Failed to connect to headless Chromium DevTools endpoint.');
  }

  const ws = new WebSocket(targetWs);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params?.exceptionDetails?.text || 'Runtime exception');
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const loadDone = new Promise((resolve) => {
    const onMsg = (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.method === 'Page.loadEventFired') {
        ws.removeEventListener('message', onMsg);
        resolve();
      }
    };
    ws.addEventListener('message', onMsg);
  });
  await send('Page.navigate', { url: stageUrl });
  await loadDone;

  async function evalAsync(expression) {
    const res = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result?.value;
  }

  const ready = await evalAsync('window.__STAGE_READY');

  return {
    mode: 'cdp',
    ready,
    errors,
    evaluate: (fn) => evalAsync(`(${fn.toString()})()`),
    renderFrame: (t) => evalAsync(`window.render(${Number(t)})`),
    capturePngBuffer: async () => {
      const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      return Buffer.from(data, 'base64');
    },
    captureJpegBuffer: async (quality = 94) => {
      const { data } = await send('Page.captureScreenshot', {
        format: 'jpeg',
        quality,
        fromSurface: true,
      });
      return Buffer.from(data, 'base64');
    },
    close: async () => {
      try {
        ws.close();
      } catch {}
      try {
        proc.kill();
      } catch {}
      await new Promise((r) => setTimeout(r, 250));
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {}
    },
  };
}

/* --------------------------------------------------------------------------
   Video Encoding + 15 MiB Size Budget Enforcement + ffprobe Verification
   -------------------------------------------------------------------------- */

function probeMedia(filePath) {
  const raw = execFileSync(
    FFPROBE,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  return JSON.parse(raw);
}

async function encodeFullVideo(driver, { slug, duration, audioPath, outMp4 }) {
  const totalFrames = Math.ceil(duration * FPS);
  console.log(`[build] Rendering ${totalFrames} deterministic frames (${WIDTH}x${HEIGHT} @ ${FPS}fps)...`);

  const ffArgs = [
    '-y',
    '-v',
    'error',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-framerate',
    String(FPS),
    '-i',
    'pipe:0',
    '-i',
    audioPath,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    '-maxrate',
    '4200k',
    '-bufsize',
    '8400k',
    '-pix_fmt',
    'yuv420p',
    '-r',
    String(FPS),
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-shortest',
    '-movflags',
    '+faststart',
    outMp4,
  ];

  const ff = spawn(FFMPEG, ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffExit = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))));
  });

  const t0 = Date.now();
  for (let f = 0; f < totalFrames; f++) {
    const t = f / FPS;
    await driver.renderFrame(t);
    const frameBuf = await driver.captureJpegBuffer(95);
    if (!ff.stdin.write(frameBuf)) {
      await new Promise((res) => ff.stdin.once('drain', res));
    }
    if ((f + 1) % 60 === 0 || f === totalFrames - 1) {
      const pct = (((f + 1) / totalFrames) * 100).toFixed(0);
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      process.stdout.write(`\r[build] ${slug}: ${f + 1}/${totalFrames} frames (${pct}%) · ${elapsed}s elapsed`);
    }
  }
  process.stdout.write('\n');
  ff.stdin.end();
  await ffExit;

  // Enforce <= 15 MiB artifact size budget automatically
  let sizeBytes = fs.statSync(outMp4).size;
  if (sizeBytes > MAX_SIZE_BYTES) {
    console.warn(
      `[build] Output ${(sizeBytes / 1048576).toFixed(2)} MiB exceeds 15 MiB budget; transcoding to calibrated target bitrate...`
    );
    const targetTotalBps = Math.floor((14.2 * 1024 * 1024 * 8) / duration);
    const audioBps = 128000;
    const videoKbps = Math.max(800, Math.floor((targetTotalBps - audioBps) / 1000));
    const tmpMp4 = outMp4 + '.repack.mp4';
    execFileSync(FFMPEG, [
      '-y',
      '-v',
      'error',
      '-i',
      outMp4,
      '-c:v',
      'libx264',
      '-preset',
      'slow',
      '-b:v',
      `${videoKbps}k`,
      '-maxrate',
      `${Math.round(videoKbps * 1.25)}k`,
      '-bufsize',
      `${videoKbps * 2}k`,
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      tmpMp4,
    ]);
    fs.renameSync(tmpMp4, outMp4);
    sizeBytes = fs.statSync(outMp4).size;
  }

  return sizeBytes;
}

/* --------------------------------------------------------------------------
   CLI Entrypoint
   -------------------------------------------------------------------------- */

async function main() {
  const argv = process.argv.slice(2);
  const checkOnly = argv.includes('--check');
  const filmDirArg = argv.find((a) => !a.startsWith('-'));

  if (!filmDirArg) {
    console.error('Usage: node tools/video-build/build.mjs <docs/video/NN-slug> [--check]');
    process.exit(1);
  }

  const filmDir = path.resolve(filmDirArg);
  const slug = path.basename(filmDir);
  const stagePath = path.join(filmDir, 'stage.html');
  const timingPath = path.join(filmDir, 'timing.js');
  const masterWav = path.join(CACHE_ROOT, slug, 'master.wav');
  const filmMp3 = path.join(filmDir, `${slug}.mp3`);
  const audioPath = fs.existsSync(masterWav) ? masterWav : filmMp3;

  if (!fs.existsSync(stagePath)) throw new Error(`Missing stage.html at ${stagePath}`);
  if (!fs.existsSync(timingPath)) throw new Error(`Missing timing.js at ${timingPath}. Run tools/video-audio/mix.mjs first.`);
  if (!checkOnly && !fs.existsSync(audioPath)) {
    throw new Error(`Missing mastered audio (${masterWav} or ${filmMp3}). Run tools/video-audio/mix.mjs first.`);
  }

  const relStage = path.relative(VIDEO_ROOT, stagePath).replace(/\\/g, '/');
  const srv = await startVideoStaticServer(VIDEO_ROOT);
  const stageUrl = `${srv.origin}/${relStage}?render=1`;

  let driver;
  try {
    driver = await openStageDriver(stageUrl);
    const { backend, duration, scenes } = driver.ready;
    console.log(
      `[build] Stage ready (${driver.mode} | 3D backend: ${backend} | duration: ${duration.toFixed(2)}s | scenes: ${scenes})`
    );

    // Asset & DOM integrity check
    const audit = await driver.evaluate(() => {
      const imgs = [...document.querySelectorAll('img')];
      const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
      const timing = window.VIDEO_TIMING;
      const missingScenes = (timing?.scenes || [])
        .filter((s) => !document.getElementById(s.id))
        .map((s) => s.id);
      return {
        brokenImgs,
        missingScenes,
        imgCount: imgs.length,
        sceneTimings: timing?.scenes || [],
      };
    });

    if (audit.brokenImgs.length > 0) {
      throw new Error(`Broken images detected in stage.html: ${audit.brokenImgs.join(', ')}`);
    }
    if (audit.missingScenes.length > 0) {
      throw new Error(`Scenes in timing.js missing from stage.html: ${audit.missingScenes.join(', ')}`);
    }

    if (checkOnly) {
      const qaDir = path.join(CACHE_ROOT, slug, 'qa-frames');
      fs.mkdirSync(qaDir, { recursive: true });
      const keyTimes = [];
      for (const sc of audit.sceneTimings) {
        const span = Math.max(0.2, sc.end - sc.start);
        keyTimes.push({ label: `${sc.id}-enter`, t: sc.start + Math.min(0.25, span * 0.1) });
        keyTimes.push({ label: `${sc.id}-mid`, t: sc.start + span * 0.55 });
        keyTimes.push({ label: `${sc.id}-peak`, t: sc.start + span * 0.82 });
      }
      for (let i = 0; i < keyTimes.length; i++) {
        const kt = keyTimes[i];
        await driver.renderFrame(kt.t);
        const png = await driver.capturePngBuffer();
        const file = path.join(qaDir, `${String(i + 1).padStart(2, '0')}-${kt.label}-${kt.t.toFixed(2)}s.png`);
        fs.writeFileSync(file, png);
      }
      console.log(
        `[build] --check PASS: ${audit.imgCount} images verified, 0 missing scenes, ${driver.errors.length} runtime errors.`
      );
      console.log(`[build] Rendered ${keyTimes.length} QA key frames -> ${path.relative(REPO_ROOT, qaDir)}`);
      if (driver.errors.length > 0) {
        console.warn('[build] Runtime warnings/errors:', driver.errors);
      }
      return;
    }

    const outMp4 = path.join(filmDir, `${slug}.mp4`);
    const sizeBytes = await encodeFullVideo(driver, { slug, duration, audioPath, outMp4 });
    const probe = probeMedia(outMp4);
    const vStream = probe.streams.find((s) => s.codec_type === 'video');
    const aStream = probe.streams.find((s) => s.codec_type === 'audio');

    console.log(
      `[build] SUCCESS -> ${path.relative(REPO_ROOT, outMp4)} (${(sizeBytes / 1048576).toFixed(2)} MiB)`
    );
    console.log(
      `[build] ffprobe: video=${vStream?.codec_name} ${vStream?.width}x${vStream?.height} @ ${vStream?.r_frame_rate} | ` +
        `audio=${aStream?.codec_name} ${aStream?.sample_rate}Hz ${aStream?.channels}ch | ` +
        `duration=${Number(probe.format?.duration || 0).toFixed(2)}s`
    );

    if (sizeBytes > MAX_SIZE_BYTES) {
      throw new Error(`Encoded MP4 exceeds 15 MiB limit (${(sizeBytes / 1048576).toFixed(2)} MiB).`);
    }
  } finally {
    if (driver) await driver.close();
    await srv.close();
  }
}

main().catch((err) => {
  console.error('[build] ERROR:', err.message);
  process.exit(1);
});
