#!/usr/bin/env node
/**
 * Quinntyne Brown Studio — Live Angular App Click-Through & Real-Code Capture Tool
 *
 * Builds and serves the REAL Angular applications (`marketing`, `admin`, `client`)
 * using `--configuration acceptance` with controlled Playwright fixtures (mirroring
 * `e2e/page-objects/studio-fixture.ts` and `e2e/demo/photographs.ts` — no SQL Server
 * LocalDB required) to capture crisp 1920x1080 screenshots and exact element coordinates,
 * and extracts syntax-highlighted verbatim code excerpts from `backend/src/` and
 * `frontend/projects/`.
 *
 * Usage:
 *   node tools/video-record/capture.mjs docs/video/00-studio-showcase [--rebuild]
 *   node tools/video-record/capture.mjs --code backend/src/QuinntyneBrownStudio.Domain/Policies/DiscountPolicy.cs --lines 6-48 --lang cs
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const FRONTEND_DIR = path.join(REPO_ROOT, 'frontend');
const E2E_DIR = path.join(REPO_ROOT, 'e2e');
const CACHE_APPS_DIR = path.join(REPO_ROOT, 'docs', 'video', '.cache', 'apps');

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
  '.ico': 'image/x-icon',
};

/* --------------------------------------------------------------------------
   Real-Code Extractor & Syntax Highlighter (Zero External Dependencies)
   -------------------------------------------------------------------------- */

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const LANG_KEYWORDS = {
  cs: new Set([
    'using', 'namespace', 'public', 'private', 'protected', 'internal', 'sealed', 'static',
    'class', 'record', 'struct', 'interface', 'enum', 'readonly', 'async', 'await', 'var',
    'return', 'if', 'else', 'for', 'foreach', 'while', 'switch', 'case', 'new', 'null',
    'true', 'false', 'is', 'not', 'and', 'or', 'void', 'decimal', 'string', 'int', 'bool',
    'double', 'long', 'throw', 'try', 'catch', 'in', 'out', 'ref', 'this', 'base', 'get', 'set',
  ]),
  ts: new Set([
    'import', 'export', 'from', 'default', 'function', 'const', 'let', 'var', 'return',
    'if', 'else', 'for', 'of', 'in', 'while', 'async', 'await', 'class', 'interface',
    'type', 'enum', 'implements', 'extends', 'public', 'private', 'protected', 'readonly',
    'new', 'null', 'undefined', 'true', 'false', 'as', 'typeof', 'void', 'throw', 'try', 'catch',
  ]),
  sql: new Set([
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
    'CREATE', 'TABLE', 'INDEX', 'JOIN', 'LEFT', 'INNER', 'ON', 'ORDER', 'BY', 'GROUP',
    'AND', 'OR', 'NOT', 'NULL', 'AS', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  ]),
};

export function highlightLineHtml(line, lang = 'cs') {
  const keywords = LANG_KEYWORDS[lang] || LANG_KEYWORDS.ts;
  // Single-pass tokenizer so HTML tags never collide with source code characters
  const tokenRegex =
    /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?m?\b|\b[A-Z][A-Za-z0-9_]*\b|\b[a-z_][A-Za-z0-9_]*\b)/g;

  let out = '';
  let lastIdx = 0;
  let m;
  while ((m = tokenRegex.exec(line)) !== null) {
    if (m.index > lastIdx) {
      out += escapeHtml(line.slice(lastIdx, m.index));
    }
    const tok = m[0];
    if (tok.startsWith('//')) {
      out += `<span class="tok-cm">${escapeHtml(tok)}</span>`;
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      out += `<span class="tok-str">${escapeHtml(tok)}</span>`;
    } else if (/^\d/.test(tok)) {
      out += `<span class="tok-num">${escapeHtml(tok)}</span>`;
    } else if (keywords.has(tok) || (lang === 'sql' && keywords.has(tok.toUpperCase()))) {
      out += `<span class="tok-kw">${escapeHtml(tok)}</span>`;
    } else if (/^[A-Z]/.test(tok)) {
      out += `<span class="tok-ty">${escapeHtml(tok)}</span>`;
    } else {
      out += escapeHtml(tok);
    }
    lastIdx = tokenRegex.lastIndex;
  }
  if (lastIdx < line.length) {
    out += escapeHtml(line.slice(lastIdx));
  }
  return out;
}

/**
 * Extracts verbatim lines from a repository file and renders them as `.code-line` HTML rows.
 */
export function extractCodeSnippet({ file, startLine = 1, endLine = 24, lang }) {
  const abs = path.isAbsolute(file) ? file : path.join(REPO_ROOT, file);
  if (!fs.existsSync(abs)) {
    throw new Error(`Code file not found: ${file}`);
  }
  const rel = path.relative(REPO_ROOT, abs).replace(/\\/g, '/');
  const resolvedLang = lang || path.extname(abs).replace(/^\./, '') || 'ts';
  const allLines = fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const slice = allLines.slice(Math.max(0, startLine - 1), Math.min(allLines.length, endLine));

  // Trim common leading indentation so excerpts fit cleanly in the split-screen panel
  const nonEmpty = slice.filter((l) => l.trim().length > 0);
  const minIndent = nonEmpty.reduce((min, l) => {
    const spaces = l.match(/^(\s*)/)[1].length;
    return Math.min(min, spaces);
  }, Infinity);
  const trimIndent = Number.isFinite(minIndent) ? minIndent : 0;

  const html = slice
    .map((raw, idx) => {
      const ln = startLine + idx;
      const trimmed = raw.slice(trimIndent);
      return `<div class="code-line" data-line="${ln}"><span class="ln">${ln}</span><span>${highlightLineHtml(trimmed, resolvedLang)}</span></div>`;
    })
    .join('\n');

  return { file: rel, lang: resolvedLang, startLine, endLine: startLine + slice.length - 1, html };
}

/* --------------------------------------------------------------------------
   Angular Acceptance App Builder & Static SPA Server
   -------------------------------------------------------------------------- */

export function ensureAcceptanceApp(appName, { rebuild = false } = {}) {
  const outDir = path.join(CACHE_APPS_DIR, appName);
  const browserDir = path.join(outDir, 'browser');
  const indexHtml = path.join(browserDir, 'index.html');

  if (!rebuild && fs.existsSync(indexHtml)) {
    return browserDir;
  }

  if (!fs.existsSync(path.join(FRONTEND_DIR, 'node_modules'))) {
    throw new Error(
      `frontend/node_modules is missing. Run "npm ci" inside frontend/ before capturing live Angular screenshots.`
    );
  }

  fs.mkdirSync(outDir, { recursive: true });
  console.log(`[capture] Building Angular "${appName}" (--configuration acceptance)...`);
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  execFileSync(
    npxCmd,
    ['ng', 'build', appName, '--configuration', 'acceptance', '--output-path', outDir],
    {
      cwd: FRONTEND_DIR,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    }
  );

  if (!fs.existsSync(indexHtml)) {
    throw new Error(`Expected built Angular index.html at ${indexHtml}`);
  }
  return browserDir;
}

export function startSpaServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeRel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safeRel);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(rootDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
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
   Playwright Loader + Rich StudioFixture (Mirrors e2e/page-objects/studio-fixture.ts)
   -------------------------------------------------------------------------- */

export async function loadPlaywright() {
  const candidates = [
    path.join(E2E_DIR, 'node_modules', 'playwright'),
    path.join(E2E_DIR, 'node_modules', '@playwright', 'test'),
    path.join(REPO_ROOT, 'node_modules', 'playwright'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      const req = createRequire(import.meta.url);
      return req(c);
    }
  }
  throw new Error(
    'Playwright not found in e2e/node_modules. Run "npm ci" inside e2e/ first.'
  );
}

/**
 * Generates deterministic fine-art photography placeholder Data URLs using the same
 * visual palette & optical bokeh aesthetic as `e2e/demo/photographs.ts`.
 */
export async function generateStudioPhotoUrls(page) {
  const palettes = {
    'okafor-01.jpg': { from: '#c9a27a', to: '#5b4634', light: '#ffe8c2', portrait: false, seed: 7 },
    'okafor-02.jpg': { from: '#8f9a7c', to: '#3f4a35', light: '#eef3d8', portrait: true, seed: 138 },
    'okafor-03.jpg': { from: '#d7b39a', to: '#7a4f3f', light: '#fff1e6', portrait: false, seed: 269 },
    'okafor-04.jpg': { from: '#7c8fa3', to: '#2f3a49', light: '#e3ecf7', portrait: true, seed: 400 },
    'okafor-05.jpg': { from: '#b4a58a', to: '#4a4235', light: '#f7f1df', portrait: false, seed: 531 },
    'okafor-06.jpg': { from: '#9c7f8a', to: '#3d2f36', light: '#f3e3ea', portrait: true, seed: 662 },
  };
  return page.evaluate((specs) => {
    const out = {};
    for (const [name, p] of Object.entries(specs)) {
      const canvas = document.createElement('canvas');
      canvas.width = p.portrait ? 800 : 1200;
      canvas.height = p.portrait ? 1200 : 800;
      const g = canvas.getContext('2d');
      const { width, height } = canvas;
      let state = p.seed;
      const rand = () => {
        state = (state * 1103515245 + 12345) % 2147483648;
        return state / 2147483648;
      };
      const bg = g.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, p.from);
      bg.addColorStop(1, p.to);
      g.fillStyle = bg;
      g.fillRect(0, 0, width, height);
      for (let i = 0; i < 16; i++) {
        const r = 36 + rand() * 120;
        const x = rand() * width;
        const y = rand() * height * 0.72;
        const glow = g.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, p.light + 'bb');
        glow.addColorStop(0.55, p.light + '33');
        glow.addColorStop(1, p.light + '00');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      const subj = g.createRadialGradient(width * 0.5, height * 0.78, 0, width * 0.5, height * 0.78, Math.min(width, height) * 0.42);
      subj.addColorStop(0, p.to + 'cc');
      subj.addColorStop(1, p.to + '00');
      g.fillStyle = subj;
      g.fillRect(0, 0, width, height);
      const vig = g.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.74);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.48)');
      g.fillStyle = vig;
      g.fillRect(0, 0, width, height);
      out[name] = canvas.toDataURL('image/jpeg', 0.88);
    }
    return out;
  }, palettes);
}

/**
 * Creates a seeded controlled fixture compatible with `studio-providers.acceptance.ts`
 * and `quote-provider.acceptance.ts` across Marketing, Admin, and Client apps.
 */
export function createSeededStudioState(photoUrls = {}, role = 'Administrator') {
  const photoEntries = Object.entries(photoUrls).map(([name, url], i) => ({
    id: `photo-${i + 1}`,
    name,
    available: true,
    state: 'Ready',
    selected: i < 4,
    thumbnailUrl: url,
    previewUrl: url,
    url,
    capturedAt: '2026-10-18T14:20:00Z',
    aiSuggestions: i === 0 ? ['Sharp focus', 'Balanced golden-hour exposure'] : ['Ready for gallery'],
  }));

  const state = {
    authenticated: true,
    role,
    comingSoon: false,
    sequence: 100,
    records: {
      studios: [
        {
          id: 'studio-junction',
          name: 'Junction Studio',
          hourlyFee: '65.00',
          enabled: true,
          isBase: true,
          version: 1,
          resolvedAddress: { label: '2 Junction Road, Toronto, ON', latitude: 43.6655, longitude: -79.4654 },
        },
        {
          id: 'studio-distillery',
          name: 'Distillery Loft',
          hourlyFee: '95.00',
          enabled: true,
          isBase: false,
          version: 1,
          resolvedAddress: { label: '55 Mill Street, Toronto, ON', latitude: 43.6503, longitude: -79.3596 },
        },
      ],
      photographers: [
        { id: 'photog-1', name: 'Quinntyne Brown', email: 'quinntyne@qbs.ca', active: true, version: 1 },
        { id: 'photog-2', name: 'Maya Baptiste', email: 'maya@qbs.ca', active: true, version: 1 },
      ],
      sessions: [
        {
          id: 'session-okafor',
          name: 'Okafor Family Portraits',
          service: 'FamilyPortrait',
          startsAt: '2026-10-18T14:00:00Z',
          endsAt: '2026-10-18T16:00:00Z',
          photographerId: 'photog-1',
          photographerName: 'Quinntyne Brown',
          clientIds: ['client-a'],
          photoCount: photoEntries.length,
          expiresAt: '2027-10-18T16:00:00Z',
          version: 1,
        },
        {
          id: 'session-lawrence',
          name: 'St. Lawrence Hall Wedding',
          service: 'Wedding',
          startsAt: '2027-06-19T14:00:00Z',
          endsAt: '2027-06-19T22:00:00Z',
          photographerId: 'photog-1',
          photographerName: 'Quinntyne Brown',
          clientIds: ['client-a'],
          photoCount: photoEntries.length,
          expiresAt: '2028-06-19T22:00:00Z',
          version: 1,
        },
      ],
      'public-galleries': [
        {
          id: 'gal-autumn',
          title: 'Family portraits, autumn light',
          slug: 'family-portraits-autumn-light',
          description: 'Warm golden-hour portraits captured in High Park and Junction Studio.',
          published: true,
          coverPhotoId: 'photo-3',
          coverUrl: photoEntries[2]?.previewUrl,
          photoIds: photoEntries.slice(0, 4).map((p) => p.id),
          version: 1,
        },
        {
          id: 'gal-wedding',
          title: 'St. Lawrence Hall Wedding',
          slug: 'st-lawrence-hall-wedding',
          description: 'Editorial wedding coverage across Old Toronto.',
          published: true,
          coverPhotoId: 'photo-1',
          coverUrl: photoEntries[0]?.previewUrl,
          photoIds: photoEntries.slice(0, 5).map((p) => p.id),
          version: 1,
        },
      ],
      promotions: [
        {
          id: 'promo-autumn',
          title: 'Autumn family sessions',
          description: 'A relaxed hour at Junction Studio or a Toronto park, with ten retouched photographs.',
          indicativePrice: '495.00',
          published: true,
          version: 1,
        },
      ],
      'print-options': [
        { id: 'po-1', name: 'Fine art print', dimensions: '8 × 10 in', finish: 'Matte', unitPrice: '45.00', enabled: true, version: 1 },
        { id: 'po-2', name: 'Gallery print', dimensions: '16 × 20 in', finish: 'Lustre', unitPrice: '120.00', enabled: true, version: 1 },
      ],
      equipment: [
        { id: 'eq-1', name: 'Profoto B10 lighting kit', description: 'Two heads, stands and a large octabox.', quantity: 2, rentalRate: '85.00', version: 1 },
      ],
      vendors: [
        { id: 'ven-1', name: 'Lina Moreau', email: 'lina@example.com', phone: '416 555 0134', role: 'MakeupArtist', version: 1 },
      ],
      content: [
        {
          id: 'content-home',
          pageKey: 'home',
          heading: 'Your story, thoughtfully photographed.',
          body: 'Weddings, events, headshots and family portraits across Toronto.',
          publishedHeading: 'Your story, thoughtfully photographed.',
          publishedBody: 'Weddings, events, headshots and family portraits across Toronto.',
          version: 1,
        },
      ],
      clients: [{ id: 'client-a', name: 'Amara Okafor', email: 'amara.okafor@example.com' }],
      albums: [
        {
          id: 'album-wall',
          name: 'Wall gallery',
          orderedPhotoIds: ['photo-2', 'photo-5', 'photo-4'],
          photos: [photoEntries[1], photoEntries[4], photoEntries[3]].filter(Boolean),
          version: 1,
        },
      ],
      'print-requests': [
        {
          id: 'pr-101',
          reference: 'PR-2026-101',
          clientName: 'Amara Okafor',
          state: 'Pending',
          total: { amount: '285.00', currency: 'CAD' },
          notes: 'Could the 16 × 20 be framed in oak?',
          version: 1,
        },
      ],
      inquiries: [
        {
          id: 'inq-1',
          name: 'Devon & Claire',
          email: 'devon@example.com',
          message: 'Looking for full-day wedding coverage in October at St. Lawrence Hall.',
          state: 'New',
          submittedAt: '2026-10-18T16:40:00Z',
          version: 1,
        },
      ],
    },
    photos: {
      'session-okafor': photoEntries,
      'session-lawrence': photoEntries,
    },
    rates: {
      id: 'rates',
      version: 1,
      serviceRates: { Wedding: '250.00', Event: '175.00', Headshot: '150.00', FamilyPortrait: '195.00' },
      costRates: { travel: '0.85', equipment: '45.00', lunch: '22.00', assistant: '40.00' },
    },
    discounts: {
      id: 'discounts',
      version: 1,
      advanceRule: { id: 'adv-1', enabled: true, percentage: '10', threshold: 60 },
      weekdayRule: { id: 'wk-1', enabled: true, percentage: '5', weekdays: ['Tuesday', 'Wednesday', 'Thursday'] },
      codeRules: [{ id: 'code-1', code: 'AUTUMN26', enabled: true, percentage: '15', validFrom: '2026-01-01', validTo: '2027-12-31' }],
    },
    studioDetails: {
      id: 'studio-details',
      version: 1,
      email: 'hello@quinntynebrownstudio.ca',
      phone: '416-555-0194',
      hours: 'Tuesday–Sunday, 9:00 AM – 7:00 PM ET',
      replyNote: 'We reply to every inquiry within one business day.',
    },
  };

  function photoById(id) {
    return photoEntries.find((p) => p.id === id) || { id, name: 'Unavailable photo', available: false };
  }

  function calculateQuote(input) {
    const money = (num) => ({ amount: num.toFixed(2), currency: 'CAD' });
    const serviceRates = { Wedding: 250, Event: 175, Headshot: 150, FamilyPortrait: 195 };
    const rate = serviceRates[input?.service] || 250;
    const start = input?.startsAt ? new Date(input.startsAt) : null;
    const end = input?.endsAt ? new Date(input.endsAt) : null;
    const hours = start && end && end > start ? Math.max(1, (end - start) / 3600000) : 8;
    const photography = hours * rate;
    const travel = 12 * 0.85;
    const equipment = Number(input?.equipmentUnits || 0) * 45;
    const lunch = Number(input?.lunchCount || 0) * 22;
    const assistant = Number(input?.assistantCount || 0) * hours * 40;
    const parking = (input?.locations || []).reduce((s, l) => s + Number(l.parkingAmount || 0), 0);
    const studioFees = (input?.locations || []).reduce((s, l) => s + (l.studioId ? Number(l.studioHours || 0) * 65 : 0), 0);

    const lines = [
      { kind: 'photography', quantity: String(hours), amount: money(photography), locationIndex: null },
      { kind: 'travel', quantity: '12', amount: money(travel), locationIndex: null },
    ];
    if (equipment > 0) lines.push({ kind: 'equipment', quantity: String(input.equipmentUnits), amount: money(equipment), locationIndex: null });
    if (lunch > 0) lines.push({ kind: 'lunch', quantity: String(input.lunchCount), amount: money(lunch), locationIndex: null });
    if (assistant > 0) lines.push({ kind: 'assistant', quantity: String(Number(input.assistantCount) * hours), amount: money(assistant), locationIndex: null });
    if (parking > 0) lines.push({ kind: 'parking', quantity: '1', amount: money(parking), locationIndex: 0 });
    if (studioFees > 0) lines.push({ kind: 'studio', quantity: String(input.locations[0].studioHours), amount: money(studioFees), locationIndex: 0 });

    const subtotal = photography + travel + equipment + lunch + assistant + parking + studioFees;
    const hasCode = String(input?.code || '').trim().toUpperCase() === 'AUTUMN26';
    const pct = hasCode ? 15 : 10;
    const discAmt = Math.round(subtotal * pct) / 100;
    const total = subtotal - discAmt;

    return {
      inputRevision: input?.inputRevision ?? 1,
      configurationRevision: 1,
      lines,
      subtotal: money(subtotal),
      total: money(total),
      discount: {
        kind: hasCode ? 'Code' : 'Advance',
        ruleId: hasCode ? 'code-1' : 'adv-1',
        percentage: String(pct),
        amount: money(discAmt),
        codeError: input?.code && !hasCode ? 'This code cannot be applied.' : null,
      },
      availability: {
        available: true,
        photographerIds: ['photog-1'],
        reasonCode: null,
      },
    };
  }

  function invoke(service, method, args) {
    if (service === 'quote') {
      if (method === 'getStudios') return state.records.studios;
      if (method === 'resolveLocation') {
        const q = String(args[0] || 'St. Lawrence Hall, Toronto');
        return [{ label: `${q} — Old Toronto, ON`, latitude: 43.6501, longitude: -79.3752 }];
      }
      if (method === 'calculate') return calculateQuote(args[0]);
    }

    const map = {
      vendor: 'vendors',
      photographer: 'photographers',
      session: 'sessions',
      promotion: 'promotions',
      'print-option': 'print-options',
      'public-gallery': 'public-galleries',
      studio: 'studios',
      equipment: 'equipment',
    };
    const key = map[service];
    if (key) {
      if (method === 'list') return state.records[key];
      if (method === 'get') return state.records[key].find((r) => r.id === args[0]);
      if (method === 'published') {
        return state.records[key]
          .filter((r) => r.published || r.enabled)
          .map((r) => ({
            ...r,
            revision: r.version,
            consultationNotice: 'Subject to change following detailed consultation.',
            photos: (r.photoIds || []).map(photoById),
          }));
      }
      if (method === 'publishedGallery') {
        const g = state.records[key].find((r) => r.slug === args[0] && r.published) || state.records[key][0];
        return { ...g, photos: (g.photoIds || []).map(photoById) };
      }
    }
    if (service === 'catalog') return state.records[args[0]] || [];
    if (service === 'launch' && method === 'state') return { comingSoon: state.comingSoon };
    if (service === 'auth' && method === 'session') {
      return { authenticated: state.authenticated, id: 'client-a', roles: [state.role] };
    }
    if (service === 'rate') return state.rates;
    if (service === 'discount') return state.discounts;
    if (service === 'studio-details') return state.studioDetails;
    if (service === 'content') {
      const c = state.records.content[0];
      return { heading: c.publishedHeading, body: c.publishedBody };
    }
    if (service === 'client-gallery') {
      if (method === 'clients') return state.records.clients;
      if (method === 'list') return state.records.sessions;
      const g = state.records.sessions.find((s) => s.id === args[0]) || state.records.sessions[0];
      return { ...g, photos: state.photos[g.id] || photoEntries };
    }
    if (service === 'album') {
      if (method === 'list') return state.records.albums;
      return state.records.albums.find((a) => a.id === args[0]) || state.records.albums[0];
    }
    if (service === 'photo' && method === 'list') {
      return { photos: state.photos[args[0]] || photoEntries, nextCursor: null };
    }
    if (service === 'print-request') {
      if (method === 'list') return state.records['print-requests'];
      return state.records['print-requests'][0];
    }
    if (service === 'inquiry') {
      if (method === 'list') return state.records.inquiries;
      return state.records.inquiries[0];
    }
    return [];
  }

  return { state, invoke };
}

export async function installFixture(context, { photoUrls, role = 'Administrator' }) {
  const { invoke } = createSeededStudioState(photoUrls, role);
  await context.exposeBinding('__qbsControlled', async (_src, service, method, args) => {
    try {
      return { value: invoke(service, method, args) };
    } catch (error) {
      return { error: { status: 503, message: error instanceof Error ? error.message : String(error) } };
    }
  });
  await context.route('**/api/**', (route) => route.abort('blockedbyclient'));
  await context.addInitScript(() => {
    const w = window;
    const callQuote = async (method, args) => {
      const res = await w.__qbsControlled('quote', method, args);
      if (res.error) throw new Error(res.error.message);
      return res.value;
    };
    w.__qbsQuoteMock = {
      getStudios: () => callQuote('getStudios', []),
      resolveLocation: (address) => callQuote('resolveLocation', [address]),
      calculate: (input) => callQuote('calculate', [input]),
    };
  });
}

/** Measures center percentage (0..100) of a Playwright locator for exact stage cursor & lens targeting. */
export async function measureLocatorPercent(page, locator) {
  const vp = page.viewportSize() || { width: 1920, height: 1080 };
  const box = await locator.boundingBox();
  if (!box) return null;
  return {
    xPct: Number((((box.x + box.width / 2) / vp.width) * 100).toFixed(2)),
    yPct: Number((((box.y + box.height / 2) / vp.height) * 100).toFixed(2)),
    box,
  };
}

/* --------------------------------------------------------------------------
   CLI Entrypoint
   -------------------------------------------------------------------------- */

async function main() {
  const argv = process.argv.slice(2);

  // Code extraction mode
  if (argv.includes('--code')) {
    const file = argv[argv.indexOf('--code') + 1];
    const linesArg = argv.includes('--lines') ? argv[argv.indexOf('--lines') + 1] : '1-24';
    const lang = argv.includes('--lang') ? argv[argv.indexOf('--lang') + 1] : undefined;
    const [s, e] = linesArg.split('-').map(Number);
    const res = extractCodeSnippet({ file, startLine: s || 1, endLine: e || 24, lang });
    console.log(res.html);
    return;
  }

  const filmDirArg = argv.find((a) => !a.startsWith('-'));
  const rebuild = argv.includes('--rebuild');
  if (!filmDirArg) {
    console.error('Usage: node tools/video-record/capture.mjs <docs/video/NN-slug> [--rebuild]');
    process.exit(1);
  }

  const filmDir = path.resolve(filmDirArg);
  const configPath = path.join(filmDir, 'capture.config.mjs');
  if (!fs.existsSync(configPath)) {
    throw new Error(`Missing capture.config.mjs in ${filmDir}`);
  }

  const cfgMod = await import(pathToFileURL(configPath).href);
  const shotsDir = path.join(filmDir, 'shots');
  fs.mkdirSync(shotsDir, { recursive: true });

  const helpers = {
    repoRoot: REPO_ROOT,
    filmDir,
    shotsDir,
    ensureAcceptanceApp: (appName) => ensureAcceptanceApp(appName, { rebuild }),
    startSpaServer,
    loadPlaywright,
    generateStudioPhotoUrls,
    installFixture,
    measureLocatorPercent,
    extractCodeSnippet,
  };

  const result = await cfgMod.runCapture(helpers);
  const manifestPath = path.join(shotsDir, 'capture-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(result || {}, null, 2) + '\n');
  console.log(`[capture] Wrote manifest -> ${path.relative(REPO_ROOT, manifestPath)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('[capture] ERROR:', err.message);
    process.exit(1);
  });
}
