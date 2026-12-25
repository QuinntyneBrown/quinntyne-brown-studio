import { button, captureJourney, css, field, fill, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 23,
  slug: '23-configure-print-options-and-prices',
  title: 'Configure print options and prices',
  app: 'admin',
  headline: 'One list, *every print.*',
  lead: 'Sizes, finishes and prices in a single catalog that feeds the public price list and client orders.',
  pills: ['Size, finish, price', 'Enable or retire', 'Orders re-checked'],
  say: 'Print prices appear on the public site, and in every client order. They come from one list.',
  steps: [
    {
      id: 'add',
      chapter: 'Add',
      open: '/print-options',
      click: button('Add print option'),
      after: (p) => fill(p, { Name: 'Panorama', Dimensions: '12 × 36 in', Finish: 'Matte', 'Unit price (CAD)': '165.00' }),
      show: field('Dimensions'),
      lens: field('Dimensions'),
      tag: 'Size',
      title: 'Add *a new size*',
      sub: 'Name, dimensions, finish and a Canadian price.',
      kpi: ['Panorama', '165.00 CAD'],
      card: ['A new size', 'Name, dimensions, finish and price.'],
      say: 'Add a new size: a wide panorama, with its dimensions, finish, and price.',
    },
    {
      id: 'publish',
      chapter: 'Publish',
      url: '/print-options',
      click: button('Save'),
      after: (p) => text('Panorama')(p).waitFor(),
      show: css('.records__row:has-text("Panorama")'),
      title: 'Save, and it is *on sale*',
      sub: 'Enabled options reach the site and client orders together.',
      kpi: ['Appears in', 'Two places'],
      card: ['Published twice', 'Price list and orders, from one save.'],
      say: 'Save it once. The public price list and client orders both have it.',
    },
    {
      id: 'reprice',
      chapter: 'Reprice',
      url: '/print-options',
      before: async (p) => {
        await css('.records__row:has-text("Gallery print") button')(p).click();
        await field('Unit price (CAD)')(p).fill('128.00');
      },
      click: button('Save'),
      after: (p) => text('Saved successfully.')(p).waitFor(),
      show: css('.records__row:has-text("Gallery print")'),
      title: 'Change *a price*',
      sub: 'Submitted requests keep the price they were sent with.',
      kpi: ['Past requests', 'Unchanged'],
      card: ['Prices move', 'Requests already sent do not.'],
      say: 'Change a price whenever you need to. Requests already submitted keep the one they were sent with.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs',
    lines: [32, 46],
    spotlight: '32-34',
    beside: 'reprice',
    title: 'No stale *price tags*',
    flow: [['Angular', 'CatalogPage'], ['Store', 'PrintOption'], ['Workflow', 'PriceLines']],
    note: 'A changed revision sends the client back to review, never a surprise total.',
    say: 'If a price changes while a client is ordering, they are asked to review it first. Nobody pays a surprise.',
  },
  outro: { title: 'Change it here, *change it everywhere.*', say: 'One list, and no contradictions.' },
  next: '24 · Galleries',
};

export const runCapture = (h) => captureJourney(h, film);
