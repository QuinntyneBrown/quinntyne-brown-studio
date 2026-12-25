import { button, captureJourney, css, field, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 21,
  slug: '21-configure-studios-and-travel-base',
  title: 'Configure studios and travel base',
  app: 'admin',
  headline: 'Where every trip *begins.*',
  lead: 'Add studio spaces with real addresses and hourly fees, and choose the one base that travel is measured from.',
  pills: ['Resolved addresses', 'Hourly fees', 'One travel base'],
  say: 'Every kilometre in a quote is measured from somewhere. This is where you choose it.',
  seed: (fx) => {
    fx.operations.set('studio.save', (studio) => {
      if (studio.isBase) for (const other of fx.records.studios) other.isBase = false;
      return fx.save('studios', studio);
    });
  },
  steps: [
    {
      id: 'space',
      chapter: 'Space',
      open: '/studios',
      before: (p) => field('Studio name')(p).fill('Lakeview loft'),
      click: field('Hourly fee (CAD)'),
      act: (p) => field('Hourly fee (CAD)')(p).fill('80'),
      lens: field('Hourly fee (CAD)'),
      tag: 'Per hour',
      title: 'Describe *the space*',
      sub: 'A name, and an hourly fee that quotes will use.',
      kpi: ['Fee', '80 / hour'],
      card: ['Your spaces', 'Named, priced, and ready to book.'],
      say: 'Add a space, with a name and an hourly fee. Quotes will use that fee directly.',
    },
    {
      id: 'address',
      chapter: 'Address',
      url: '/studios',
      before: async (p) => {
        await field('Address')(p).fill('14 Lake Shore Boulevard, Toronto');
        await button('Find address')(p).click();
        await css('.settings__candidate')(p).waitFor();
      },
      click: css('.settings__candidate'),
      after: (p) => text(/^Selected:/)(p).waitFor(),
      show: text(/^Selected:/),
      lens: text(/^Selected:/),
      tag: 'Confirmed',
      title: 'Confirm *a real address*',
      sub: 'Look it up and pick a match. Free text is not enough.',
      kpi: ['Address', 'Resolved'],
      card: ['A real place', 'Confirmed on the map, not just typed.'],
      say: 'Look up the address, and pick the match. Travel needs a real place, not only a line of text.',
    },
    {
      id: 'base',
      chapter: 'Base',
      url: '/studios',
      click: field('Use as travel base'),
      lens: field('Use as travel base'),
      tag: 'Only one',
      title: 'Make it *the base*',
      sub: 'Quoted travel starts and ends at the base.',
      kpi: ['Bases', 'Exactly one'],
      say: 'Tick travel base, and every quoted trip starts and ends here.',
    },
    {
      id: 'save',
      chapter: 'Save',
      url: '/studios',
      click: button('Save'),
      after: (p) => text('Saved successfully.')(p).waitFor(),
      show: css('.records__row'),
      title: 'Save, *and the base moves*',
      sub: 'The previous base steps down automatically.',
      kpi: ['Studios', 'Two'],
      card: ['One base, always', 'The old one steps down by itself.'],
      say: 'Save, and the old base steps down by itself. There is only ever one.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs',
    lines: [130, 144],
    spotlight: '134-143',
    beside: 'base',
    title: 'Only ever *one base*',
    flow: [['Angular', 'SettingsPage'], ['API', 'Studio'], ['Catalog', 'Validate']],
    note: 'The old base is cleared in the same transaction that sets the new one.',
    say: 'In the same transaction, any other base is cleared. The studio never has two, and never has a gap.',
  },
  outro: { title: 'A fixed point, *a fair price.*', say: 'Know where you start, and every distance is fair.' },
  next: '22 · Discounts',
};

export const runCapture = (h) => captureJourney(h, film);
