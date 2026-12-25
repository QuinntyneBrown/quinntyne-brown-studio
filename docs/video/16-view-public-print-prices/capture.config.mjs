import { button, captureJourney, css, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 16,
  slug: '16-view-public-print-prices',
  title: 'View public print prices',
  app: 'marketing',
  headline: 'What a print costs, *no asking.*',
  lead: 'Sizes, finishes and current prices, in the open, from the same list clients order from.',
  pills: ['Current CAD prices', 'Enabled sizes only', 'One shared catalog'],
  say: 'How much is a print? You should not have to ask.',
  seed: (fx) => {
    fx.records['print-options'].push(
      { id: 'print-3', version: 1, name: 'Desk print', dimensions: '5 × 7 in', finish: 'Matte', unitPrice: '28.00', enabled: true },
      { id: 'print-4', version: 1, name: 'Mural', dimensions: '40 × 60 in', finish: 'Canvas', unitPrice: '640.00', enabled: false },
    );
  },
  steps: [
    {
      id: 'find',
      chapter: 'Find',
      open: '/',
      click: css('#public-navigation a:has-text("Prints")'),
      after: (p) => text('Fine art print')(p).waitFor(),
      title: 'Open *the price list*',
      sub: 'No account and no form. Just the prices.',
      kpi: ['Sign-in', 'Not needed'],
      card: ['In the open', 'No account, and no form to fill.'],
      say: 'Choose prints from the menu. No account, no form, just the list.',
    },
    {
      id: 'compare',
      chapter: 'Compare',
      url: '/prints',
      lens: css('article >> nth=0 >> .price__total'),
      tag: 'Per print',
      title: 'Compare *sizes and finishes*',
      sub: 'Every print the studio offers today, side by side.',
      kpi: ['Currency', 'CAD'],
      card: ['Side by side', 'Size, finish and price together.'],
      say: 'Compare sizes and finishes side by side, each with its current price.',
    },
    {
      id: 'recover',
      chapter: 'Recover',
      url: '/prints',
      before: async (p, c) => {
        c.fx.failures.set('print-option.published', { status: 503, message: 'Prices are unavailable right now.' });
        await p.goto(`${c.origin}/prints`, { waitUntil: 'networkidle' });
        c.fx.failures.clear();
      },
      click: button('Retry loading'),
      after: (p) => text('Fine art print')(p).waitFor(),
      title: 'A hiccup? *Try again*',
      sub: 'If prices cannot load, the page says so and offers a retry.',
      kpi: ['Recovery', 'One click'],
      card: ['Never a dead end', 'A clear message and one retry.'],
      say: 'And if the prices cannot load, the page says so. One click, and they are back.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Presentation/Presentation.cs',
    lines: [63, 74],
    spotlight: '64',
    beside: 'compare',
    title: 'One catalog, *two audiences*',
    flow: [['Angular', 'PublicPage'], ['API', 'Presentation'], ['Store', 'PrintOption']],
    note: 'Switch a size off, and it leaves the public list and client orders together.',
    say: 'One catalog feeds both this page and client orders. Switch a size off, and it disappears from both.',
  },
  outro: { title: 'Prices, *in plain sight.*', say: 'No asking, no waiting. Just the price.' },
  next: '17 · About',
};

export const runCapture = (h) => captureJourney(h, film);
