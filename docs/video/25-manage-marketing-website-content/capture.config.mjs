import { button, captureJourney, field, fill, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 25,
  slug: '25-manage-marketing-website-content',
  title: 'Manage marketing website content',
  app: 'admin',
  headline: 'Your words, *when you are ready.*',
  lead: 'Edit headings and copy for four public pages, keep drafts private, and publish in one step.',
  pills: ['Four pages', 'Private drafts', 'Atomic publishing'],
  say: 'Good words take a few tries. Nobody needs to watch.',
  seed: (fx) => {
    fx.records.content = fx.records.content.filter((page) => page.pageKey === 'home');
  },
  steps: [
    {
      id: 'edit',
      chapter: 'Edit',
      open: '/content',
      click: button('Edit'),
      after: (p) => fill(p, { Heading: 'Honest photographs, beautifully kept.', Body: 'Weddings, events, headshots and family portraits, made with care in Toronto.' }),
      show: field('Heading'),
      lens: field('Heading'),
      tag: 'New heading',
      title: 'Rewrite *the home page*',
      sub: 'A heading and body copy for home, services, about and contact.',
      kpi: ['Pages', 'Four'],
      card: ['Four pages', 'Home, services, about and contact.'],
      say: 'Open the home page copy, and try a new heading. Four pages work the same way.',
    },
    {
      id: 'draft',
      chapter: 'Draft',
      url: '/content',
      click: button('Save'),
      after: (p) => text('Saved successfully.')(p).waitFor(),
      show: text('Saved successfully.'),
      lens: text('Saved successfully.'),
      tag: 'Draft only',
      title: 'Save it *as a draft*',
      sub: 'Visitors keep seeing the last published version.',
      kpi: ['Public site', 'Unchanged'],
      card: ['Private drafts', 'Visitors see only what you published.'],
      say: 'Save without publishing, and it is a draft. Visitors still see the old words.',
    },
    {
      id: 'publish',
      chapter: 'Publish',
      url: '/content',
      before: async (p) => {
        await button('Edit')(p).click();
        await field('Publish this revision')(p).check();
      },
      click: button('Save'),
      after: async (p, c) => {
        await p.waitForTimeout(300);
        const home = c.fx.records.content.find((page) => page.pageKey === 'home');
        if (!home.publishedHeading.startsWith('Honest')) throw new Error('The revision was not published.');
      },
      show: text('Saved successfully.'),
      title: 'Publish *in one step*',
      sub: 'Heading and body change together, never half a page.',
      kpi: ['Goes live', 'All at once'],
      card: ['All at once', 'Heading and body, in the same moment.'],
      say: 'When it reads right, tick publish, and save. The heading and body go live together.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Presentation/Presentation.cs',
    lines: [21, 33],
    spotlight: '28-30',
    beside: 'draft',
    title: 'Two copies, *one switch*',
    flow: [['Angular', 'SettingsPage'], ['API', 'Presentation'], ['Store', 'Content']],
    note: 'Without the publish flag, the public copy is carried over untouched.',
    say: 'Each page holds a draft and a published copy. Without the publish flag, the public one carries over untouched.',
  },
  outro: { title: 'Say it *when it is right.*', say: 'Take your time. The site will wait.' },
  next: '26 · Offers',
};

export const runCapture = (h) => captureJourney(h, film);
