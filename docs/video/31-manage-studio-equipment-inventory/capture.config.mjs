import { button, captureJourney, css, field, fill, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 31,
  slug: '31-manage-studio-equipment-inventory',
  title: 'Manage studio equipment inventory',
  app: 'admin',
  headline: 'Know *what is on the shelf.*',
  lead: 'Track equipment, quantities and reference rental rates, without ever losing a colleague’s changes.',
  pills: ['Quantities', 'Reference rental rates', 'Safe for two editors'],
  say: 'How many light kits do we own? It should not take a trip to the storage room to find out.',
  seed: (fx) => {
    fx.records.equipment = [
      { id: 'equipment-1', version: 1, name: '85 mm portrait lens', description: 'Fast prime for portraits.', quantity: 1, referenceRentalRate: '35.00' },
    ];
  },
  steps: [
    {
      id: 'add',
      chapter: 'Add',
      open: '/equipment',
      click: button('Add equipment'),
      after: (p) => fill(p, { Name: 'Location lighting kit', Description: 'Two heads, stands and a large octabox.', Quantity: '2', 'Reference rental rate': '85.00' }),
      show: field('Quantity'),
      lens: field('Quantity'),
      tag: 'In stock',
      title: 'Add *a piece of kit*',
      sub: 'Name, description, quantity and an optional rental rate.',
      kpi: ['Quantity', 'Two'],
      card: ['What you own', 'Described, counted, and priced.'],
      say: 'Add a lighting kit. Say what is in it, how many you have, and what it would cost to rent.',
    },
    {
      id: 'save',
      chapter: 'Save',
      url: '/equipment',
      click: button('Save'),
      after: (p) => text('Location lighting kit')(p).waitFor(),
      show: css('.records__row:has-text("Location lighting kit")'),
      lens: css('.records__row:has-text("Location lighting kit") .records__detail'),
      tag: 'On the shelf',
      title: 'See it *at a glance*',
      sub: 'The whole inventory, with quantities in view.',
      kpi: ['Inventory', 'Up to date'],
      card: ['At a glance', 'The whole shelf, in one list.'],
      say: 'Save it, and the whole shelf is in one list, with every quantity in view.',
    },
    {
      id: 'conflict',
      chapter: 'Conflict',
      url: '/equipment',
      before: async (p, c) => {
        await css('.records__row:has-text("Location lighting kit") button')(p).click();
        await field('Quantity')(p).fill('3');
        c.fx.failures.set('catalog.save', { status: 409, message: 'This record changed. Reload before saving.' });
      },
      click: button('Save'),
      after: (p) => text(/This record changed/)(p).waitFor(),
      show: text(/This record changed/),
      lens: text(/This record changed/),
      tag: 'Not overwritten',
      title: 'Two editors, *no lost work*',
      sub: 'A stale save is refused, and your draft stays on screen.',
      kpi: ['Overwritten', 'Nothing'],
      card: ['No lost work', 'The second save asks you to look first.'],
      say: 'And if a colleague changed it first, your save is refused, and what you typed stays on screen.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Infrastructure/Persistence/SqlStudioTransaction.cs',
    lines: [27, 40],
    spotlight: '31-32',
    beside: 'conflict',
    title: 'One check *protects everything*',
    flow: [['Angular', 'CatalogPage'], ['API', 'Equipment'], ['EF Core', 'Transaction']],
    note: 'Every catalog record is saved through this same version check.',
    say: 'Two lines protect every catalog record, not only this one. If the version moved, nothing is overwritten.',
  },
  outro: { title: 'Thirty-one journeys, *one studio.*', say: 'And that is the studio: thirty-one journeys, all in one place.' },
  next: null,
};

export const runCapture = (h) => captureJourney(h, film);
