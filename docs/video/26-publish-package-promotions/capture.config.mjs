import { button, captureJourney, css, field, fill, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 26,
  slug: '26-publish-package-promotions',
  title: 'Publish package promotions',
  app: 'admin',
  headline: 'An offer, *ready to share.*',
  lead: 'Write a package, set an indicative price, publish it, and take it down when the season ends.',
  pills: ['Indicative CAD price', 'Publish or withdraw', 'Notice protected'],
  say: 'Spring is coming, and the studio has an offer in mind. Two minutes, start to finish.',
  steps: [
    {
      id: 'write',
      chapter: 'Write',
      open: '/promotions',
      click: button('Add promotion'),
      after: (p) => fill(p, { Title: 'Spring blossom sessions', Description: 'One hour under the cherry trees, with twelve retouched photographs.', 'Indicative price (CAD)': '540.00' }),
      show: field('Indicative price (CAD)'),
      lens: field('Indicative price (CAD)'),
      tag: 'Starting price',
      title: 'Write *the offer*',
      sub: 'A title, what is included, and an indicative price.',
      kpi: ['Starts at', '540.00 CAD'],
      card: ['A clear offer', 'What it is, and where it starts.'],
      say: 'Add a promotion. Give it a title, say what is included, and set a starting price.',
    },
    {
      id: 'publish',
      chapter: 'Publish',
      url: '/promotions',
      before: (p) => field('Published')(p).check(),
      click: button('Save'),
      after: (p) => text('Spring blossom sessions')(p).waitFor(),
      show: css('.records__row:has-text("Spring blossom sessions")'),
      title: 'Publish *with one tick*',
      sub: 'Unticked, it stays a draft. Ticked, it is on the site.',
      kpi: ['Public page', 'Packages'],
      card: ['One tick', 'Draft or live, you decide.'],
      say: 'Tick published, save, and it appears on the public packages page.',
    },
    {
      id: 'withdraw',
      chapter: 'Withdraw',
      url: '/promotions',
      before: async (p) => {
        await css('.records__row:has-text("Autumn family sessions") button')(p).click();
        await field('Published')(p).uncheck();
      },
      click: button('Save'),
      after: async (p, c) => {
        await text('Saved successfully.')(p).waitFor();
        if (c.fx.records.promotions[0].published) throw new Error('The promotion is still published.');
      },
      show: text('Saved successfully.'),
      title: 'Retire *last season’s*',
      sub: 'Withdraw an offer and keep it for next year.',
      kpi: ['Deleted', 'Nothing'],
      card: ['Kept for next year', 'Withdrawn from the site, not deleted.'],
      say: 'Autumn is over, so untick that one. It leaves the site, but stays here for next year.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs',
    lines: [114, 125],
    spotlight: '114-118',
    beside: 'write',
    title: 'Three simple *checks*',
    flow: [['Angular', 'CatalogPage'], ['API', 'Promotion'], ['Catalog', 'Validate']],
    note: 'The consultation notice is added when the offer is read, so it is not editable here.',
    say: 'A title, a description, and a price that is not negative. The consultation notice is not even a field.',
  },
  outro: { title: 'Seasons change, *so can offers.*', say: 'Up in a moment, and down just as easily.' },
  next: '27 · Studio details',
};

export const runCapture = (h) => captureJourney(h, film);
