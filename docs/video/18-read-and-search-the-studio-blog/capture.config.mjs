import { callApi, captureJourney, css, photoFile, signIn, text } from '../../../tools/video-record/journey.mjs';

const articles = [
  ['Packing light for a winter elopement', 'What earns its place in the bag when a ceremony happens outdoors, in the cold.', 'okafor-04.jpg'],
  ['Finding good light in a small apartment', 'One window, a white sheet, and a little patience go a long way.', 'okafor-01.jpg'],
  ['What to wear for family portraits', 'Choose a palette, not a uniform, and let everyone feel like themselves.', 'okafor-03.jpg'],
];
const body = [
  '## Fewer bodies, more batteries',
  'A winter elopement is short, cold and unrepeatable, which argues for less gear rather than more: one camera warmed under a coat, a single fast prime, and spare batteries kept close.',
  '## What stays home',
  'The second body, the long lens, the flash. The fewer decisions made with frozen fingers, the better.',
].join('\n\n');

const film = {
  n: 18,
  slug: '18-read-and-search-the-studio-blog',
  title: 'Read and search the studio blog',
  app: 'api',
  headline: 'Notes *between sessions.*',
  lead: 'Practical stories from the studio: easy to browse, quick to search, and pleasant to read.',
  pills: ['Published stories', 'Keyword search', 'RSS and Atom feeds'],
  say: 'What should we wear? What about the light? The studio writes its answers down.',
  prepare: async (_, c) => {
    await signIn(c);
    for (const [title, abstract, image] of articles) {
      const asset = await callApi(c, 'POST', '/blog/api/digital-assets', { multipart: { file: photoFile(c, image) } });
      const article = await callApi(c, 'POST', '/blog/api/articles', { title, abstract, body, featuredImageId: asset.digitalAssetId });
      await callApi(c, 'PATCH', `/blog/api/articles/${article.articleId}/publish`, { published: true });
    }
    await c.ctx.clearCookies();
  },
  steps: [
    {
      id: 'browse',
      chapter: 'Browse',
      open: '/blog',
      show: css('.blog-post'),
      title: 'Browse *the stories*',
      sub: 'Published articles, each with its own picture and date.',
      kpi: ['Listed', 'Published only'],
      card: ['Fresh stories', 'Published notes from the studio.'],
      say: 'The blog opens on the latest stories. Drafts stay in the studio, until they are ready.',
    },
    {
      id: 'search',
      chapter: 'Search',
      url: '/blog/search',
      before: async (p, c) => {
        await p.goto(`${c.origin}/blog/search?q=light`, { waitUntil: 'networkidle' });
      },
      show: css('[data-testid=search-result]'),
      lens: css('[data-testid=search-result] mark'),
      tag: 'Match',
      title: 'Search *by a word*',
      sub: 'Matches are highlighted right in the results.',
      kpi: ['Searched for', '“light”'],
      card: ['Search that shows why', 'Every match is highlighted.'],
      say: 'Search for a word, like light, and every match is highlighted, so you see why it is there.',
    },
    {
      id: 'read',
      chapter: 'Read',
      url: '/blog/articles',
      click: css('[data-testid=search-result]:has-text("winter elopement") .article-card-link'),
      after: async (p) => {
        await css('.article-title')(p).waitFor();
        await p.waitForLoadState('networkidle');
      },
      show: css('.article-title'),
      title: 'Settle in *and read*',
      sub: 'A clean page, a comfortable column, and a reading time.',
      kpi: ['Feeds', 'RSS · Atom'],
      card: ['Made for reading', 'One column, and nothing in the way.'],
      say: 'Open a story, and the page gets out of the way: a title, a reading time, and the words.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Blog/Articles/Queries/SearchArticlesHandler.cs',
    lines: [22, 42],
    spotlight: '29-30',
    beside: 'search',
    title: 'Highlighted *on the server*',
    flow: [['Razor', '/blog/search'], ['MediatR', 'SearchArticles'], ['Service', 'Highlighter']],
    note: 'Title and abstract arrive with their matches already marked.',
    say: 'The handler marks the matches in each title and abstract, before the page is ever sent.',
  },
  outro: { title: 'Good advice, *freely given.*', say: 'A little wisdom, for before the big day.' },
  next: '19 · Rates',
};

export const runCapture = (h) => captureJourney(h, film);
