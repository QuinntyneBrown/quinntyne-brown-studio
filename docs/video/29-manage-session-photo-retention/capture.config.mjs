import { button, captureJourney, css, field, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 29,
  slug: '29-manage-session-photo-retention',
  title: 'Manage session photo retention',
  app: 'admin',
  headline: 'Kept with care, *deleted with care.*',
  lead: 'See when a session expires, extend it, find out what still depends on it, and delete only when it is safe.',
  pills: ['Expiry in view', 'Extend any time', 'Deletion is guarded'],
  say: 'Photographs cannot be kept forever by accident, and they should never be deleted by accident either.',
  seed: (fx) => {
    const id = 'session-okafor';
    fx.operations.set('retention.extend', (_, months, expiresAt) => {
      Object.assign(fx.retentions[id], { months, version: fx.retentions[id].version + 1 });
      if (expiresAt) fx.retentions[id].expiresAt = expiresAt;
      return fx.records.sessions[0];
    });
    fx.operations.set('retention.deletePhotos', () => {
      fx.retentions[id].state = 'DeletionPending';
      fx.photos[id] = [];
      return { jobId: 'job-1' };
    });
  },
  steps: [
    {
      id: 'extend',
      chapter: 'Extend',
      open: '/sessions/session-okafor',
      before: (p) => field('Extend expiry date and time')(p).fill('2028-04-19T10:00'),
      click: button('Update retention'),
      after: (p) => text(/Expires: 2028/)(p).waitFor(),
      show: text(/Expires: 2028/),
      lens: text(/Expires: 2028/),
      tag: 'New date',
      title: 'Give it *more time*',
      sub: 'A later expiry keeps client access open.',
      kpi: ['Moves', 'Only later'],
      card: ['More time', 'An extension only ever moves later.'],
      say: 'Here is when this session expires. Pick a later date, update, and client access continues.',
    },
    {
      id: 'blocked',
      chapter: 'Blocked',
      url: '/sessions/session-okafor',
      show: button('Delete session photos'),
      lens: text(/published galleries and/),
      tag: 'Still in use',
      title: 'See *what depends on it*',
      sub: 'Published galleries and open print requests block deletion.',
      kpi: ['Delete', 'Blocked'],
      card: ['Safe by default', 'Photographs in use cannot be removed.'],
      say: 'Deletion is blocked for now. One of these photographs is still in a published gallery.',
    },
    {
      id: 'confirm',
      chapter: 'Confirm',
      url: '/sessions/session-okafor',
      before: async (p, c) => {
        c.fx.retentions['session-okafor'].publishedReferences = 0;
        await p.reload({ waitUntil: 'networkidle' });
      },
      click: button('Delete session photos'),
      after: (p) => button('Confirm permanent deletion')(p).waitFor(),
      lens: css('dialog p'),
      tag: 'Permanent',
      title: 'Confirm *with full knowledge*',
      sub: 'The dialog states exactly how much will be removed.',
      kpi: ['Originals', 'Permanent'],
      card: ['No surprises', 'You see the count before you confirm.'],
      say: 'Once nothing depends on them, deletion opens up, and it tells you exactly what will go.',
    },
    {
      id: 'queued',
      chapter: 'Queued',
      url: '/sessions/session-okafor',
      click: button('Confirm permanent deletion'),
      after: (p) => text('Photo deletion queued.')(p).waitFor(),
      show: text('Photo deletion queued.'),
      lens: text('Photo deletion queued.'),
      tag: 'Under way',
      title: 'Then *it is done*',
      sub: 'Removal runs in the background. Albums keep a placeholder.',
      kpi: ['Albums', 'Keep a place'],
      say: 'Confirm, and the removal runs in the background. Client albums keep a placeholder.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Photos/RetentionWorkflows.cs',
    lines: [61, 78],
    spotlight: '71-75',
    beside: 'blocked',
    title: 'The server *checks again*',
    flow: [['Angular', 'SessionPage'], ['API', 'Retention'], ['Workflow', 'Delete']],
    note: 'If anything changed since you looked, you are asked to look again.',
    say: 'The server checks again before it acts. If anything changed since you looked, it stops and asks you to look again.',
  },
  outro: { title: 'Nothing lost *by accident.*', say: 'Kept while it matters, and removed with care.' },
  next: '30 · Vendors',
};

export const runCapture = (h) => captureJourney(h, film);
