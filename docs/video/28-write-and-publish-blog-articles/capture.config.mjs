import { callApi, captureJourney, css, photoFile, signIn, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 28,
  slug: '28-write-and-publish-blog-articles',
  title: 'Write and publish blog articles',
  app: 'api',
  headline: 'From blank page *to published.*',
  lead: 'Draft in Markdown, add a cover image, publish on purpose, and read it back as a visitor would.',
  pills: ['Markdown editor', 'Optimized images', 'Drafts stay private'],
  say: 'The studio has a story to tell. Here it goes, from blank page to published.',
  prepare: async (_, c) => {
    await signIn(c);
    const article = await callApi(c, 'POST', '/blog/api/articles', {
      title: 'What to wear for family portraits',
      abstract: 'Choose a palette, not a uniform.',
      body: 'Choose a palette, not a uniform, and let everyone feel like themselves.',
      featuredImageId: null,
    });
    await callApi(c, 'PATCH', `/blog/api/articles/${article.articleId}/publish`, { published: true });
  },
  steps: [
    {
      id: 'write',
      chapter: 'Write',
      open: '/blog/admin/articles/create',
      before: async (p) => {
        await css('input[name=title]')(p).fill('Packing light for a winter elopement');
        await css('textarea[name=abstract]')(p).fill('What earns its place in the bag when a ceremony happens outdoors, in the cold.');
      },
      click: css('textarea[name=body]'),
      act: (p) =>
        css('textarea[name=body]')(p).fill(
          '## Fewer bodies, more batteries\n\nA winter elopement is short, cold and unrepeatable, which argues for less gear rather than more.\n\n## What stays home\n\nThe second body, the long lens, the flash.',
        ),
      title: 'Write *in Markdown*',
      sub: 'A title, an abstract, and the story itself.',
      kpi: ['Status', 'Draft'],
      card: ['Just write', 'Plain Markdown, and a clear layout.'],
      say: 'A title, a short abstract, and the story itself, in simple Markdown.',
    },
    {
      id: 'cover',
      chapter: 'Cover',
      url: '/blog/admin/articles/create',
      click: css('[data-testid=featured-image-button]'),
      after: async (p, c) => {
        await css('#chooser-file-input')(p).setInputFiles(photoFile(c, 'okafor-04.jpg'));
        await css('#upload-btn')(p).click();
        await css('#image-chooser-modal')(p).waitFor({ state: 'hidden' });
        await css('[data-testid=featured-image-preview]')(p).waitFor();
      },
      show: css('[data-testid=featured-image-preview]'),
      title: 'Add *a cover image*',
      sub: 'Uploads are validated, and web-sized copies are made for you.',
      kpi: ['Images', 'Optimized'],
      card: ['A cover that loads fast', 'Web-sized copies, made for you.'],
      say: 'Add a cover image. The upload is checked, and lighter copies are made for the web.',
    },
    {
      id: 'publish',
      chapter: 'Publish',
      url: '/blog/admin/articles',
      before: async (p) => {
        await css('[data-testid=create-btn]')(p).click();
        await css('[data-testid=publish-btn]')(p).waitFor();
        await p.waitForLoadState('networkidle');
      },
      click: css('[data-testid=publish-btn]'),
      after: async (p) => {
        await css('[data-testid=toolbar-badge]:has-text("Published")')(p).waitFor();
        await p.waitForLoadState('networkidle');
      },
      lens: css('[data-testid=toolbar-badge]'),
      tag: 'Now live',
      title: 'Publish *on purpose*',
      sub: 'It is saved as a draft first. Nobody sees it until you say so.',
      kpi: ['Before this', 'Private'],
      card: ['On purpose', 'A draft, until you decide otherwise.'],
      say: 'It saves as a draft first. Nobody outside can see it, until you press publish.',
    },
    {
      id: 'read',
      chapter: 'Read',
      open: '/blog/articles/packing-light-for-a-winter-elopement',
      url: '/blog/articles',
      show: css('.article-title'),
      title: 'Read it *as a visitor*',
      sub: 'The same words and picture, on the public page.',
      kpi: ['Visible to', 'Everyone'],
      say: 'And here it is, exactly as a visitor sees it. Nothing had to be typed twice.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Blog/Articles/Commands/PublishArticleCommandHandler.cs',
    lines: [14, 29],
    spotlight: '19-21',
    beside: 'publish',
    title: 'No lost *edits*',
    flow: [['Razor', 'Articles/Edit'], ['MediatR', 'PublishArticle'], ['Store', 'Article']],
    note: 'A stale version tag is refused, so one editor cannot overwrite another.',
    say: 'Each article carries a version. If someone else changed it first, publishing is refused, not overwritten.',
  },
  outro: { title: 'Told well, *and out there.*', say: 'One more story, out in the world.' },
  next: '29 · Retention',
};

export const runCapture = (h) => captureJourney(h, film);
