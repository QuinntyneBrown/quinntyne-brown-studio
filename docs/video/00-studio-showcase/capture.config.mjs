/**
 * Live Angular App Click-Through & Real-Code Capture configuration for
 * `docs/video/00-studio-showcase/`.
 *
 * Captures real 1920x1080 screenshots from the built Angular `marketing`,
 * `admin`, and `client` apps using `--configuration acceptance` and controlled
 * fixtures (no SQL Server LocalDB required), and extracts verbatim syntax-highlighted
 * C# code from `backend/src/QuinntyneBrownStudio.Domain/Policies/DiscountPolicy.cs`.
 */

import fs from 'node:fs';
import path from 'node:path';

export async function runCapture(h) {
  const pw = await h.loadPlaywright();

  // Build acceptance bundles for marketing, admin, and client
  const marketingDir = h.ensureAcceptanceApp('marketing');
  const adminDir = h.ensureAcceptanceApp('admin');
  const clientDir = h.ensureAcceptanceApp('client');

  const marketingSrv = await h.startSpaServer(marketingDir);
  const adminSrv = await h.startSpaServer(adminDir);
  const clientSrv = await h.startSpaServer(clientDir);

  const browser = await pw.chromium.launch({ headless: true });
  const coords = {};

  try {
    // Generate realistic fine-art placeholder photographs once in-browser
    const helperCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const helperPage = await helperCtx.newPage();
    const photoUrls = await h.generateStudioPhotoUrls(helperPage);
    await helperCtx.close();

    // ------------------------------------------------------------------
    // 1. MARKETING APP — Home & Portfolio Gallery Click-Through (1920x1080)
    // ------------------------------------------------------------------
    const mktCtx = await browser.newContext({
      viewport: { width: 1440, height: 860 },
      deviceScaleFactor: 1.333333,
    });
    await h.installFixture(mktCtx, { photoUrls, role: 'Administrator' });
    const mktPage = await mktCtx.newPage();

    await mktPage.goto(`${marketingSrv.origin}/`, { waitUntil: 'networkidle' });
    await mktPage.waitForTimeout(500);
    // Measure "Portfolio" or featured gallery link for accurate cursor targeting
    const portfolioLink = mktPage.getByRole('link', { name: /Portfolio|Family portraits/i }).first();
    coords.homeGalleryLink = await h.measureLocatorPercent(mktPage, portfolioLink);
    await mktPage.screenshot({ path: path.join(h.shotsDir, 'marketing-home.png') });

    // Click into published public gallery
    await mktPage.goto(`${marketingSrv.origin}/galleries/family-portraits-autumn-light`, {
      waitUntil: 'networkidle',
    });
    await mktPage.waitForTimeout(500);
    await mktPage.screenshot({ path: path.join(h.shotsDir, 'marketing-gallery.png') });

    // ------------------------------------------------------------------
    // 2. MARKETING APP — Live Quote Calculator Click-Through
    // ------------------------------------------------------------------
    await mktPage.goto(`${marketingSrv.origin}/quote`, { waitUntil: 'networkidle' });
    await mktPage.waitForTimeout(450);

    // Fill realistic Toronto wedding quote details
    const serviceSel = mktPage.getByLabel('Service', { exact: true });
    if (await serviceSel.count()) await serviceSel.selectOption('Wedding');

    const dateInput = mktPage.getByLabel('Date', { exact: true });
    if (await dateInput.count()) await dateInput.fill('2027-06-19');
    const startInput = mktPage.getByLabel('Start time', { exact: true });
    if (await startInput.count()) await startInput.fill('10:00');
    const endInput = mktPage.getByLabel('End time', { exact: true });
    if (await endInput.count()) await endInput.fill('18:00');

    const addrInput = mktPage.getByLabel('Address', { exact: true });
    if (await addrInput.count()) {
      await addrInput.fill('St. Lawrence Hall, Toronto');
      const findBtn = mktPage.getByRole('button', { name: 'Find address', exact: true });
      if (await findBtn.count()) {
        await findBtn.click();
        await mktPage.waitForTimeout(250);
        const selectBtn = mktPage.getByRole('button', { name: /Select$/ }).first();
        if (await selectBtn.count()) await selectBtn.click();
      }
    }

    const codeInput = mktPage.getByLabel('Discount code', { exact: true });
    if (await codeInput.count()) await codeInput.fill('AUTUMN26');

    const equipInput = mktPage.getByLabel('Equipment units', { exact: true });
    if (await equipInput.count()) await equipInput.fill('2');
    const assistInput = mktPage.getByLabel('Assistants', { exact: true });
    if (await assistInput.count()) await assistInput.fill('1');

    await mktPage.waitForTimeout(600);
    const totalEl = mktPage.getByTestId('quote-total').first();
    coords.quoteTotal = (await totalEl.count())
      ? await h.measureLocatorPercent(mktPage, totalEl)
      : { xPct: 76, yPct: 48 };
    await mktPage.screenshot({ path: path.join(h.shotsDir, 'marketing-quote.png') });
    await mktCtx.close();

    // ------------------------------------------------------------------
    // 3. ADMIN APP — Sessions & Photo Review Workspace
    // ------------------------------------------------------------------
    const adminCtx = await browser.newContext({
      viewport: { width: 1440, height: 860 },
      deviceScaleFactor: 1.333333,
    });
    await h.installFixture(adminCtx, { photoUrls, role: 'Administrator' });
    const adminPage = await adminCtx.newPage();
    await adminPage.goto(`${adminSrv.origin}/sessions`, { waitUntil: 'networkidle' });
    await adminPage.waitForTimeout(500);
    await adminPage.screenshot({ path: path.join(h.shotsDir, 'admin-sessions.png') });
    await adminCtx.close();

    // ------------------------------------------------------------------
    // 4. CLIENT APP — Private Session Galleries
    // ------------------------------------------------------------------
    const clientCtx = await browser.newContext({
      viewport: { width: 1440, height: 860 },
      deviceScaleFactor: 1.333333,
    });
    await h.installFixture(clientCtx, { photoUrls, role: 'Client' });
    const clientPage = await clientCtx.newPage();
    await clientPage.goto(`${clientSrv.origin}/galleries/session-okafor`, { waitUntil: 'networkidle' });
    await clientPage.waitForTimeout(500);
    await clientPage.screenshot({ path: path.join(h.shotsDir, 'client-gallery.png') });
    await clientCtx.close();
  } finally {
    await browser.close();
    await marketingSrv.close();
    await adminSrv.close();
    await clientSrv.close();
  }

  // Extract verbatim syntax-highlighted C# code from Domain/Policies/DiscountPolicy.cs
  const snippet = h.extractCodeSnippet({
    file: 'backend/src/QuinntyneBrownStudio.Domain/Policies/DiscountPolicy.cs',
    startLine: 18,
    endLine: 47,
    lang: 'cs',
  });
  fs.writeFileSync(path.join(h.shotsDir, 'discount-policy.html'), snippet.html + '\n');

  console.log('[capture] Captured 5 live Angular screenshots + DiscountPolicy.cs real-code panel.');
  return {
    shots: [
      'marketing-home.png',
      'marketing-gallery.png',
      'marketing-quote.png',
      'admin-sessions.png',
      'client-gallery.png',
    ],
    coords,
    code: {
      file: snippet.file,
      startLine: snippet.startLine,
      endLine: snippet.endLine,
      lang: snippet.lang,
    },
  };
}
