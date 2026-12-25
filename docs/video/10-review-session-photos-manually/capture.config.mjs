import { button, captureJourney, css, field } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 10,
  slug: '10-review-session-photos-manually',
  title: 'Review session photos manually',
  app: 'admin',
  headline: 'Your eye *decides.*',
  lead: 'Browse the session, open any frame, recover a failed preview, and choose the keepers yourself.',
  pills: ['Keyboard friendly', 'Retry failed previews', 'No AI required'],
  say: 'Software can sort photographs. Choosing them still takes a photographer.',
  seed: (fx) => {
    const failed = fx.photos['session-okafor'][1];
    const { url, thumbnailUrl } = failed;
    Object.assign(failed, { state: 'Failed', url: null, thumbnailUrl: null, failure: 'Preview could not be created.' });
    fx.operations.set('photo.retry', () => {
      Object.assign(failed, { state: 'Ready', url, thumbnailUrl, failure: null });
      return { id: failed.id, state: 'Processing' };
    });
  },
  steps: [
    {
      id: 'inspect',
      chapter: 'Inspect',
      open: '/sessions/session-okafor',
      click: button('View okafor-03.jpg'),
      after: (p) => css('dialog img')(p).waitFor(),
      title: 'Look *closely*',
      sub: 'Open any thumbnail as a full preview. Escape brings you back.',
      kpi: ['Close with', 'Escape'],
      card: ['A proper look', 'Full previews, mouse or keyboard.'],
      say: 'Open any thumbnail for a proper look. Press escape, and you are back where you were.',
    },
    {
      id: 'retry',
      chapter: 'Retry',
      url: '/sessions/session-okafor',
      before: async (p) => {
        await p.keyboard.press('Escape');
        await css('dialog')(p).waitFor({ state: 'detached' });
      },
      click: button('Retry preview · okafor-02.jpg'),
      after: (p) => css('img[alt="okafor-02.jpg"]')(p).waitFor(),
      show: css('.photo-grid__tile'),
      title: 'Recover *a failed preview*',
      sub: 'The original is safe, so a preview can always be made again.',
      kpi: ['Original', 'Untouched'],
      card: ['Second chances', 'A failed preview is one click from fixed.'],
      say: 'One preview did not convert. The original is safe, so ask again, and there it is.',
    },
    {
      id: 'select',
      chapter: 'Select',
      url: '/sessions/session-okafor',
      before: (p) => field('Select okafor-01.jpg')(p).check(),
      click: field('Select okafor-02.jpg'),
      title: 'Choose *the keepers*',
      sub: 'Tick the frames worth taking further.',
      kpi: ['Chosen', 'By you'],
      card: ['Your selection', 'No suggestion needed.'],
      say: 'Then tick the keepers. No suggestions, no waiting, only your own judgement.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Photos/PhotoWorkflows.cs',
    lines: [215, 230],
    spotlight: '223-227',
    beside: 'retry',
    title: 'Try again, *safely*',
    flow: [['Angular', 'SessionPage'], ['API', 'Photos'], ['Queue', 'Preview job']],
    note: 'Only a failed preview can be retried, and it queues a new job.',
    say: 'Only a failed preview can be retried. It goes back to processing, and a fresh job is queued.',
  },
  outro: { title: 'Chosen *by hand.*', say: 'The tools step back, and the photographer chooses.' },
  next: '11 · Invitations',
};

export const runCapture = (h) => captureJourney(h, film);
