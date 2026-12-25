/**
 * Quinntyne Brown Studio — journey film composer.
 *
 * A journey film is one declarative `capture.config.mjs` (see `docs/video/README.md`). This module
 * walks the real application through its steps, records a before/after screenshot and the exact
 * position of every clicked element, and composes `stage.html`, `script.md` and `README.md`.
 *
 * Angular journeys run the acceptance builds against `e2e/page-objects/studio-fixture.ts` itself.
 * Server-rendered journeys (`app: 'api'`) run the published API on a disposable LocalDB database.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { withApiStack } from './api-stack.mjs';

// The stage's browser viewport is 1458x634; capturing at the same aspect ratio means nothing is
// cropped and a measured percentage is the same percentage on stage.
const VIEWPORT = { width: 1280, height: 557 };
const SCALE = 1.5;
const HOST = 'quinntynebrown.studio';

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Escapes text, then lets `*word*` become the display face's italic accent. */
const accent = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const plain = (s) => String(s).replace(/\*/g, '');
const pad = (n) => String(n).padStart(2, '0');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* --------------------------------------------------------------------------
   Locator shorthands for film definitions
   -------------------------------------------------------------------------- */

export const button = (name) => (p) => p.getByRole('button', { name, exact: true }).first();
export const link = (name) => (p) => p.getByRole('link', { name, exact: true }).first();
export const field = (name) => (p) => p.getByLabel(name, { exact: true }).first();
export const text = (value) => (p) => p.getByText(value).first();
export const css = (selector) => (p) => p.locator(selector).first();
export const fill = async (p, values) => {
  for (const [name, value] of Object.entries(values)) await field(name)(p).fill(String(value));
};

/* --------------------------------------------------------------------------
   Seeding for films of server-rendered pages
   -------------------------------------------------------------------------- */

/** Calls the disposable API as whoever the browser context is signed in as. */
export async function callApi(c, method, url, data) {
  const { requestToken } = await (await c.ctx.request.get(`${c.origin}/api/auth/antiforgery`)).json();
  const body = data?.multipart ?? data?.form ? data : { data };
  const response = await c.ctx.request.fetch(c.origin + url, {
    method,
    ...body,
    headers: { 'X-XSRF-TOKEN': requestToken },
  });
  if (!response.ok()) throw new Error(`${method} ${url}: ${response.status()} ${await response.text()}`);
  const text = await response.text();
  return text ? JSON.parse(text) : undefined;
}
export const signIn = (c) => callApi(c, 'POST', '/api/auth/login', c.stack.account);
export const photoFile = (c, name) => ({
  name,
  mimeType: 'image/jpeg',
  buffer: Buffer.from(c.photoUrls[name].split(',')[1], 'base64'),
});

/* --------------------------------------------------------------------------
   Controlled studio data over the acceptance fixture
   -------------------------------------------------------------------------- */

/** Loads the acceptance suite's own fixture, so films and tests cannot drift apart. */
async function loadStudioFixture(repoRoot) {
  const e2e = path.join(repoRoot, 'e2e');
  const ts = createRequire(path.join(e2e, 'package.json'))('typescript');
  const source = fs.readFileSync(path.join(e2e, 'page-objects', 'studio-fixture.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const out = path.join(repoRoot, 'docs', 'video', '.cache', `studio-fixture-${process.pid}.mjs`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, outputText);
  try {
    return (await import(pathToFileURL(out).href)).StudioFixture;
  } finally {
    fs.rmSync(out, { force: true });
  }
}

const money = (n) => ({ amount: n.toFixed(2), currency: 'CAD' });
const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** The same arithmetic as CalculateQuoteHandler and DiscountPolicy, over the fixture's records. */
function quote(fx, input) {
  const rate = (key) => Number(fx.rates.costRates[key] ?? 0);
  const hours = (new Date(input.endsAt) - new Date(input.startsAt)) / 3600000;
  const lines = [];
  const add = (kind, count, unit, locationIndex = null) => {
    if (!['photography', 'travel'].includes(kind) && (!count || !unit)) return;
    lines.push({ kind, quantity: String(count), amount: money(cents(count * unit)), locationIndex });
  };
  add('photography', hours, Number(fx.rates.serviceRates[input.service] ?? 0));
  add('travel', 12, rate('travel'));
  add('equipment', Number(input.equipmentUnits), rate('equipment'));
  add('lunch', Number(input.lunchCount), rate('lunch'));
  add('assistant', Number(input.assistantCount) * hours, rate('assistant'));
  input.locations.forEach((stop, i) => {
    add('parking', 1, Number(stop.parkingAmount || 0), i);
    const studio = fx.records.studios.find((s) => s.id === stop.studioId);
    if (studio) add('studio', Number(stop.studioHours || 0), Number(studio.hourlyFee), i);
  });
  const subtotal = lines.reduce((sum, line) => sum + Number(line.amount.amount), 0);
  const { advanceRule, codeRules } = fx.discounts;
  const code = codeRules.find((r) => r.enabled && r.code === String(input.code ?? '').trim().toUpperCase());
  const candidates = [];
  if (code) candidates.push(['Code', code]);
  const days = (new Date(input.startsAt) - Date.now()) / 86400000;
  if (advanceRule.enabled && days >= advanceRule.threshold) candidates.push(['Advance', advanceRule]);
  candidates.sort((a, b) => Number(b[1].percentage) - Number(a[1].percentage));
  const [kind, rule] = candidates[0] ?? [null, { percentage: 0 }];
  const off = cents((subtotal * Number(rule.percentage)) / 100);
  return {
    inputRevision: input.inputRevision,
    configurationRevision: 1,
    lines,
    subtotal: money(subtotal),
    discount: {
      kind,
      percentage: Number(rule.percentage).toFixed(2),
      amount: money(off),
      codeError: input.code && !code ? 'This code cannot be applied.' : null,
    },
    total: money(subtotal - off),
    availability: { available: true, photographerIds: ['photographer-1'], reasonCode: null },
  };
}

function seedStudio(fx, photoUrls) {
  const photos = Object.entries(photoUrls).map(([name, url], i) => ({
    id: `photo-${i + 1}`,
    name,
    url,
    thumbnailUrl: url,
    state: 'Ready',
    available: true,
  }));
  Object.assign(fx.records, {
    clients: [{ id: 'client-a', email: 'amara.okafor@example.com' }],
    photographers: [
      { id: 'photographer-1', version: 1, name: 'Quinntyne Brown', active: true },
      { id: 'photographer-2', version: 1, name: 'Maya Baptiste', active: true },
    ],
    studios: [
      {
        id: 'studio-1',
        version: 1,
        name: 'Junction studio',
        hourlyFee: '65.00',
        enabled: true,
        isBase: true,
        resolvedAddress: { label: '2 Junction Road, Toronto', latitude: 43.6655, longitude: -79.4654 },
      },
    ],
    sessions: [
      {
        id: 'session-okafor',
        version: 1,
        name: 'Okafor family portraits',
        service: 'FamilyPortrait',
        startsAt: '2026-10-17T10:00:00-04:00',
        endsAt: '2026-10-17T12:00:00-04:00',
        photographerId: 'photographer-1',
        clientIds: ['client-a'],
        expiresAt: '2027-10-19T10:00:00-04:00',
      },
    ],
    'public-galleries': [
      {
        id: 'gallery-1',
        version: 1,
        title: 'Family portraits, autumn light',
        slug: 'family-portraits-autumn-light',
        published: true,
        photoIds: ['photo-3', 'photo-1', 'photo-2', 'photo-5'],
      },
    ],
    'print-options': [
      { id: 'print-1', version: 1, name: 'Fine art print', dimensions: '8 × 10 in', finish: 'Matte', unitPrice: '45.00', enabled: true },
      { id: 'print-2', version: 1, name: 'Gallery print', dimensions: '16 × 20 in', finish: 'Lustre', unitPrice: '120.00', enabled: true },
    ],
    promotions: [
      {
        id: 'promotion-1',
        version: 1,
        title: 'Autumn family sessions',
        description: 'A relaxed hour at the studio or in a park you love, with ten retouched photographs.',
        indicativePrice: '495.00',
        published: true,
      },
    ],
    content: [
      {
        id: 'content-home',
        version: 1,
        pageKey: 'home',
        heading: 'Your story, thoughtfully photographed.',
        body: 'Weddings, events, headshots and family portraits across Toronto.',
        publishedHeading: 'Your story, thoughtfully photographed.',
        publishedBody: 'Weddings, events, headshots and family portraits across Toronto.',
      },
      {
        id: 'content-services',
        version: 1,
        pageKey: 'services',
        heading: 'Photography for the days that matter.',
        body: 'Four services, one unhurried approach.',
        publishedHeading: 'Photography for the days that matter.',
        publishedBody: 'Four services, one unhurried approach.',
      },
    ],
  });
  fx.photos['session-okafor'] = photos;
  fx.retentions['session-okafor'] = {
    id: 'session-okafor',
    months: 12,
    expiresAt: '2027-10-19T10:00:00-04:00',
    version: 1,
    state: 'Active',
    impactRevision: 'current',
    photoCount: photos.length,
    publishedReferences: 1,
    unreviewedRequests: 0,
  };
  fx.rates = {
    id: 'rates',
    version: 1,
    serviceRates: { Wedding: '250.00', Event: '175.00', Headshot: '150.00', FamilyPortrait: '195.00' },
    costRates: { travel: '0.85', equipment: '45.00', lunch: '22.00', assistant: '40.00' },
  };
  fx.discounts = {
    id: 'discounts',
    version: 1,
    advanceRule: { enabled: true, percentage: '10', threshold: 60, weekdays: [] },
    weekdayRule: { enabled: false, percentage: '0', weekdays: [] },
    codeRules: [
      { code: 'AUTUMN26', enabled: true, percentage: '15', validFrom: '2026-09-01', validTo: null, weekdays: [] },
    ],
  };
  fx.operations.set('quote.getStudios', () => fx.records.studios.map(({ id, name }) => ({ id, name })));
  fx.operations.set('quote.resolveLocation', (address) => [
    { label: String(address), latitude: 43.6501, longitude: -79.3718 },
  ]);
  fx.operations.set('quote.calculate', (input) => quote(fx, input));
}

/* --------------------------------------------------------------------------
   Capture
   -------------------------------------------------------------------------- */

const settle = async (p) => {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(350);
};

const centre = async (p, locator) => {
  await locator.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await p.waitForTimeout(80);
};

async function measure(p, locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`Not on screen: ${locator}`);
  return {
    x: Number((((box.x + box.width / 2) / VIEWPORT.width) * 100).toFixed(2)),
    y: Number((((box.y + box.height / 2) / VIEWPORT.height) * 100).toFixed(2)),
  };
}

/** `CHROME_PATH` wins, as in build.mjs; an absent Playwright Chromium falls back to system Chrome. */
async function launch(chromium) {
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  return fs.existsSync(chromium.executablePath()) ? chromium.launch() : chromium.launch({ channel: 'chrome' });
}

/** Where the loupe should look: an element's words, not the middle of the box that holds them. */
async function measureText(p, locator) {
  const { x, y } = await locator.evaluate((el) => {
    const box = el.getBoundingClientRect();
    if (el.matches('input, select, textarea')) {
      const line = el.matches('textarea') ? Math.min(34, box.height / 2) : box.height / 2;
      return { x: box.left + Math.min(62, box.width / 2), y: box.top + line };
    }
    const range = document.createRange();
    range.selectNodeContents(el);
    const words = range.getBoundingClientRect();
    const at = words.width ? words : box;
    return { x: at.left + at.width / 2, y: at.top + at.height / 2 };
  });
  return {
    x: Number(((x / VIEWPORT.width) * 100).toFixed(2)),
    y: Number(((y / VIEWPORT.height) * 100).toFixed(2)),
  };
}

export async function captureJourney(h, film) {
  const { chromium } = await h.loadPlaywright();
  const browser = await launch(chromium);
  try {
    return film.app === 'api'
      ? await withApiStack(h.repoRoot, async (stack) =>
          record(h, film, browser, { origin: stack.origin, stack, photoUrls: await drawPhotos(h, browser) }),
        )
      : await recordAngular(h, film, browser);
  } finally {
    await browser.close();
  }
}

async function drawPhotos(h, browser) {
  const page = await browser.newPage();
  const photoUrls = await h.generateStudioPhotoUrls(page);
  await page.close();
  return photoUrls;
}

async function recordAngular(h, film, browser) {
  const server = await h.startSpaServer(h.ensureAcceptanceApp(film.app));
  try {
    const photoUrls = await drawPhotos(h, browser);
    const StudioFixture = await loadStudioFixture(h.repoRoot);
    const fx = new StudioFixture();
    fx.role = film.app === 'client' ? 'Client' : 'Administrator';
    seedStudio(fx, photoUrls);
    film.seed?.(fx);
    return await record(h, film, browser, { origin: server.origin, fx, photoUrls });
  } finally {
    server.server.closeAllConnections();
    await server.close();
  }
}

async function record(h, film, browser, context) {
  for (const file of fs.readdirSync(h.shotsDir)) fs.rmSync(path.join(h.shotsDir, file));
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: SCALE,
    timezoneId: 'America/Toronto',
    ignoreHTTPSErrors: true,
  });
  ctx.setDefaultTimeout(15000);
  if (context.fx) await context.fx.install(ctx);
  const c = { ...context, ctx, repoRoot: h.repoRoot };
  if (film.prepare) await film.prepare(await ctx.newPage(), c);
  const p = await ctx.newPage();
  const steps = [];
  for (const [index, step] of film.steps.entries()) {
    const id = `${pad(index + 1)}-${step.id}`;
    const shot = async (suffix) => {
      await settle(p);
      const name = `${id}${suffix}.png`;
      await p.screenshot({ path: path.join(h.shotsDir, name), animations: 'disabled' });
      return name;
    };
    const entry = { id: step.id };
    try {
      if (step.open) await p.goto(c.origin + step.open, { waitUntil: 'networkidle' });
      await step.before?.(p, c);
      if (step.click) {
        const target = step.click(p);
        await target.waitFor();
        if (step.scroll !== false) await centre(p, target);
        entry.target = await measure(p, target);
      } else if (step.show) {
        await centre(p, step.show(p));
      }
      entry.shot = await shot('');
      if (step.click) {
        if (step.act) await step.act(p, c);
        else await step.click(p).click();
        await step.after?.(p, c);
        if (step.show) {
          await step.show(p).waitFor();
          await centre(p, step.show(p));
        }
        entry.next = await shot('-after');
      }
      if (step.lens) entry.lens = await measureText(p, step.lens(p));
    } catch (error) {
      await p.screenshot({ path: path.join(h.repoRoot, 'docs/video/.cache', `${film.slug}-failure.png`) });
      throw new Error(`${film.slug} step "${step.id}": ${error.message}`);
    }
    steps.push(entry);
  }
  await ctx.close();
  const code = h.extractCodeSnippet({
    file: film.code.file,
    startLine: film.code.lines[0],
    endLine: film.code.lines[1],
    lang: film.code.lang,
  });
  compose(h.filmDir, film, steps, code);
  return { viewport: VIEWPORT, steps, code: { file: code.file, startLine: code.startLine, endLine: code.endLine } };
}

/* --------------------------------------------------------------------------
   Composition
   -------------------------------------------------------------------------- */

const CURSOR = `<svg class="stage-cursor" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                  <path d="M5 3L25 14.5L15.6 17.4L12.2 27L5 3Z" fill="#242620" stroke="#fafbf7" stroke-width="2" stroke-linejoin="round"/>
                </svg>
                <div class="click-ripple" aria-hidden="true"></div>`;
const ARROW = `<svg class="flow-arrow-svg" viewBox="0 0 40 36">
                <line x1="20" y1="2" x2="20" y2="30" stroke="rgba(220,185,108,0.45)" stroke-width="1.8" stroke-dasharray="3 3"/>
                <polygon points="15,26 25,26 20,34" fill="#dcb96c"/>
                <circle class="flow-pulse" cx="20" cy="10" r="3.5" fill="#dcb96c"/>
              </svg>`;
const TRANSITIONS = ['swipe-left', 'shutter', 'swipe-up', 'swipe-right'];

const surface = (film) =>
  ({ marketing: 'Public site', admin: 'Studio administration', client: 'Client collection', api: 'Server-rendered' })[film.app];
const address = (film, step) =>
  HOST + (film.app === 'admin' ? '/admin' : film.app === 'client' ? '/client' : '') + (step.url ?? step.open ?? '');

function browserFrame(film, step, entry, { cursor = false, lens = '', style = '' } = {}) {
  return `<div class="browser-frame">
              <div class="browser-chrome">
                <div class="browser-dots"><span></span><span></span><span></span></div>
                <div class="browser-url">${esc(address(film, step))}</div>
                <div class="browser-badge">${film.app === 'api' ? 'Razor Pages' : 'Angular 22'} · Live Capture</div>
              </div>
              <div class="browser-viewport">
                <img class="shot"${style} src="shots/${cursor || !entry.next ? entry.shot : entry.next}" alt="${esc(plain(step.title))}">
                ${cursor && entry.next ? `<img class="shot shot-next" src="shots/${entry.next}" alt="${esc(plain(step.title))}, after the click">` : ''}
                ${cursor && entry.target ? CURSOR : ''}
                ${lens}
              </div>
            </div>`;
}

function stepScene(film, step, entry, index) {
  const attrs = [];
  if (entry.target) {
    const { x, y } = entry.target;
    const from = `${clamp(x + (x > 50 ? -26 : 26), 4, 96).toFixed(1)},${clamp(y + (y > 55 ? -30 : 30), 6, 92).toFixed(1)}`;
    attrs.push(`data-cursor="${from} -> ${x},${y} @0.10..0.32"`, `data-click="${x},${y} @0.35"`, 'data-swap-at="0.39"');
  }
  if (entry.lens) attrs.push(`data-lens="${entry.lens.x},${entry.lens.y},1.6 @${entry.target ? 0.52 : 0.3}..0.96"`);
  // The callout keeps clear of whatever the viewer is being asked to look at.
  const eye = entry.lens ?? entry.target ?? { x: 0, y: 0 };
  const side = step.callout?.side ?? (eye.x > 50 ? 'left' : 'right');
  const callout = step.callout
    ? `
            <div class="stage-callout" style="${side}: 36px; bottom: 26px;" data-at="${entry.target ? 0.5 : 0.28}">
              <div class="callout-eyebrow">${esc(step.callout[0])}</div>
              <div class="callout-text">${esc(step.callout[1])}</div>
            </div>`
    : '';
  const lens = entry.lens
    ? `<div class="stage-lens" aria-hidden="true">${step.tag ? `<span class="lens-tag">${esc(step.tag)}</span>` : ''}</div>`
    : '';
  return `
        <section
          id="${step.id}"
          class="scene"
          data-chapter="${esc(step.chapter)}"
          data-transition="${TRANSITIONS[index % TRANSITIONS.length]}"
          data-theme="editorial"
          ${attrs.join('\n          ')}
        >
          <div class="scene-header">
            <div class="scene-header-copy">
              <div class="eyebrow" data-kinetic="0.06">${esc(surface(film))} · Step ${index + 1}</div>
              <h2 class="section-title" data-kinetic="0.14">${accent(step.title)}</h2>
              <p class="scene-subtitle" data-kinetic="0.22">${esc(step.sub)}</p>
            </div>
            <div class="scene-kpi-chip" data-kinetic="0.28">
              <span class="kpi-label">${esc(step.kpi[0])}</span>
              <span class="kpi-value">${esc(step.kpi[1])}</span>
            </div>
          </div>
          <div class="browser-stage-wrap">
            ${browserFrame(film, step, entry, { cursor: true, lens })}${callout}
          </div>
        </section>`;
}

/** The largest type at which every line of the excerpt fits the panel in both directions. */
function codeSize(code) {
  const rows = code.html.split('\n').map((row) =>
    row.replace(/<span class="ln">\d+<\/span>/, '').replace(/<[^>]+>/g, '').replace(/&\w+;/g, '_').length,
  );
  const size = Math.min(16, 690 / (Math.max(...rows) * 0.602), 478 / (rows.length * 1.56 + rows.length * 0.14));
  return Number(clamp(size, 9.5, 16).toFixed(1));
}

function compose(filmDir, film, steps, code) {
  const { code: c } = film;
  const shown = film.steps.findIndex((s) => s.id === c.beside);
  const beside = shown < 0 ? 0 : shown;
  const besideX = (steps[beside].lens ?? steps[beside].target ?? { x: 60 }).x;
  const size = codeSize(code);
  const cards = film.steps
    .map((step, i) => ({ step, image: steps[i].next ?? steps[i].shot }))
    .filter(({ step }) => step.card)
    .slice(0, 3);
  if (cards.length !== 3) throw new Error(`${film.slug}: exactly three steps need a card, found ${cards.length}.`);

  const html = `<!doctype html>
<!-- Generated from capture.config.mjs by tools/video-record/journey.mjs. Edit the config, then capture again. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=1920, initial-scale=1">
  <title>${pad(film.n)} · ${esc(film.title)}</title>
  <link rel="stylesheet" href="../assets/stage.css">
</head>
<body>
  <div id="viewport-shell">
    <div id="stage" data-active-theme="dark">
      <div id="stage-3d" aria-hidden="true"></div>
      <div class="stage-atmosphere" aria-hidden="true"></div>
      <div class="viewfinder-marks" aria-hidden="true">
        <span class="vf-corner vf-tl"></span><span class="vf-corner vf-tr"></span>
        <span class="vf-corner vf-bl"></span><span class="vf-corner vf-br"></span>
      </div>

      <main id="scenes">
        <section id="opening" class="scene" data-chapter="Opening" data-transition="iris" data-theme="dark">
          <div class="hero-card">
            <div class="eyebrow" data-kinetic="0.08">Journey ${pad(film.n)} · ${esc(surface(film))}</div>
            <h1 class="display-title" data-kinetic="0.22">${accent(film.headline)}</h1>
            <div class="hairline-rule" data-kinetic="0.38" data-kinetic-kind="rule"></div>
            <p class="lead-copy" data-kinetic="0.46">${esc(film.lead)}</p>
            <div class="hero-meta-strip" data-kinetic="0.62">
              ${film.pills.map((pill) => `<span class="meta-pill"><span class="dot"></span>${esc(pill)}</span>`).join('\n              ')}
            </div>
          </div>
        </section>
${film.steps.map((step, i) => stepScene(film, step, steps[i], i)).join('\n')}

        <section
          id="under-the-hood"
          class="scene"
          data-chapter="Code"
          data-transition="shutter"
          data-theme="dark-tinted"
          data-spotlight="${c.spotlight}"
          data-spotlight-at="0.24"
        >
          <div class="scene-header">
            <div class="scene-header-copy">
              <div class="eyebrow" data-kinetic="0.06">Clean Architecture · Verbatim Source</div>
              <h2 class="section-title" data-kinetic="0.14">${accent(c.title)}</h2>
            </div>
            <div class="scene-kpi-chip" data-kinetic="0.22">
              <span class="kpi-label">Lines ${code.startLine}–${code.endLine}</span>
              <span class="kpi-value">${esc(path.basename(code.file))}</span>
            </div>
          </div>
          <div class="split-stage">
            ${browserFrame(film, film.steps[beside], steps[beside], { style: ` style="object-position: ${besideX}% top;"` })}
            <div class="flow-bridge" aria-hidden="true">
              ${c.flow.map(([layer, name]) => `<div class="flow-node"><small>${esc(layer)}</small>${esc(name)}</div>`).join(`\n              ${ARROW}\n              `)}
            </div>
            <div class="code-panel">
              <div class="code-panel-head">
                <span class="code-file-path">${esc(code.file.replace('backend/src/QuinntyneBrownStudio.', '…/'))}</span>
                <span class="code-lang-pill">C#</span>
              </div>
              <div class="code-body" style="font-size: ${size}px; line-height: 1.56;">
${code.html}
              </div>
              <div class="code-spotlight-note">${esc(c.note)}</div>
            </div>
          </div>
        </section>

        <section id="outro" class="scene" data-chapter="Recap" data-transition="iris" data-theme="dark">
          <div class="scene-header">
            <div class="scene-header-copy">
              <div class="eyebrow" data-kinetic="0.06">Journey ${pad(film.n)} · ${esc(film.title)}</div>
              <h2 class="section-title" data-kinetic="0.16">${accent(film.outro.title)}</h2>
            </div>
            <div class="scene-kpi-chip" data-kinetic="0.24">
              <span class="kpi-label">${film.next ? 'Next in series' : 'Series complete'}</span>
              <span class="kpi-value">${esc(film.next ?? '31 journeys')}</span>
            </div>
          </div>
          <div class="collage-grid">
            ${cards
              .map(
                ({ step, image }, i) => `<article class="collage-card" data-kinetic="${(0.2 + i * 0.14).toFixed(2)}" data-kinetic-kind="scale">
              <div class="collage-card-media"><img src="shots/${image}" alt="${esc(step.card[0])}"></div>
              <div class="collage-card-body">
                <div class="collage-card-eyebrow">${esc(step.chapter)}</div>
                <h3 class="collage-card-title">${esc(step.card[0])}</h3>
                <p class="collage-card-desc">${esc(step.card[1])}</p>
              </div>
            </article>`,
              )
              .join('\n            ')}
          </div>
        </section>
      </main>

      <header class="stage-hud" aria-hidden="true">
        <div class="hud-progress-track"><div id="hud-progress-fill" class="hud-progress-fill"></div></div>
        <div class="hud-brand"><span class="hud-aperture-dot"></span><span>Quinntyne Brown Studio</span></div>
        <nav id="hud-chapters" class="hud-chapters"></nav>
        <div id="hud-telemetry" class="hud-telemetry">BAR 01 · 00:00</div>
      </header>
      <div class="transition-fx" aria-hidden="true">
        <div id="shutter-top" class="shutter-blade-top"></div>
        <div id="shutter-bottom" class="shutter-blade-bottom"></div>
        <div id="light-leak" class="light-leak-bar"></div>
      </div>
      <div id="stage-captions" class="stage-captions" role="status" aria-live="polite"></div>
    </div>
  </div>
  <script src="timing.js"></script>
  <script type="module" src="../assets/stage-runtime.js"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(filmDir, 'stage.html'), html.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n'));

  const chapters = [
    ['Opening', 'opening', film.say],
    ...film.steps.map((s) => [s.chapter, s.id, s.say]),
    ['Code', 'under-the-hood', c.say],
    ['Recap', 'outro', film.outro.say],
  ];
  fs.writeFileSync(
    path.join(filmDir, 'script.md'),
    `# ${pad(film.n)} · ${film.title}\n\n${chapters.map(([name, id, say]) => `## ${name} {#${id}}\n\n${say}\n`).join('\n')}`,
  );

  const dir = `docs/video/${film.slug}`;
  fs.writeFileSync(
    path.join(filmDir, 'README.md'),
    `# ${pad(film.n)} · ${film.title}

> **Surface:** ${surface(film)} · **Journey:** ${film.title} ([\`docs/journeys.md\`](../../journeys.md))

**Video:** [${film.slug}.mp4](${film.slug}.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [${film.slug}.mp3](${film.slug}.mp3) · **Transcript:** [script.md](script.md)

${film.lead}

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
${film.steps.map((s) => `| ${s.chapter} | ${plain(s.title)} | \`${address(film, s)}\` |`).join('\n')}
| Code | ${plain(c.title)} | \`${code.file}\` (lines ${code.startLine}–${code.endLine}) |

## Where the pictures come from

${
  film.app === 'api'
    ? 'The published API rendering its own Razor pages from a disposable LocalDB database, started, seeded and dropped by the capture. External services use the development adapters.'
    : `The real Angular \`${film.app}\` application (\`--configuration acceptance\`), driven over the acceptance suite's own \`StudioFixture\`. The API is not running: records and prices on screen are fixture data.`
}

## Rebuild

\`capture.config.mjs\` is the source. \`stage.html\`, \`script.md\` and this file are generated from it.

\`\`\`powershell
node tools/video-build/journeys.mjs ${film.n}
\`\`\`

Or one stage at a time:

\`\`\`powershell
node tools/video-record/capture.mjs ${dir}
node tools/video-audio/voice.mjs ${dir}
node tools/video-audio/mix.mjs ${dir}
node tools/video-build/build.mjs ${dir} --check
node tools/video-build/build.mjs ${dir}
\`\`\`
`,
  );
}
