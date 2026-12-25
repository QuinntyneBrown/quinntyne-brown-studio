import { button, captureJourney, css, field, text } from '../../../tools/video-record/journey.mjs';

const client = field('jonah.chen@example.com');

const film = {
  n: 11,
  slug: '11-invite-clients-and-assign-session-galleries',
  title: 'Invite clients and assign session galleries',
  app: 'admin',
  headline: 'The right people, *the right gallery.*',
  lead: 'Invite a client by email, then decide exactly which sessions they can see, and change your mind instantly.',
  pills: ['Links expire in 24 hours', 'Access per session', 'Revoked at once'],
  say: 'The photographs are ready. Now, who gets to see them?',
  steps: [
    {
      id: 'invite',
      chapter: 'Invite',
      open: '/invitations',
      before: (p) => field('Client email')(p).fill('jonah.chen@example.com'),
      click: button('Send invitation'),
      after: (p) => text('Invitation queued.')(p).waitFor(),
      show: text('Invitation queued.'),
      lens: text('Invitation queued.'),
      tag: 'On its way',
      title: 'Invite *by email*',
      sub: 'One address, one link, good for twenty-four hours.',
      kpi: ['Link', '24 hours'],
      card: ['One invitation', 'Single use, and it expires.'],
      say: 'Enter an email address and send. The link works once, and it expires after a day.',
    },
    {
      id: 'assign',
      chapter: 'Assign',
      open: '/sessions/session-okafor',
      before: (p) => client(p).check(),
      click: button('Save gallery access'),
      after: (p) => text('Gallery access saved.')(p).waitFor(),
      show: text('Client access'),
      lens: css('label:has-text("jonah.chen@example.com")'),
      tag: 'Has access',
      title: 'Open *one gallery*',
      sub: 'An invitation shares nothing. Access is granted session by session.',
      kpi: ['Access', 'Per session'],
      card: ['Session by session', 'Share exactly what you mean to.'],
      say: 'An invitation shares nothing by itself. You grant access here, one session at a time.',
    },
    {
      id: 'revoke',
      chapter: 'Revoke',
      url: '/sessions/session-okafor',
      before: (p) => client(p).uncheck(),
      click: button('Save gallery access'),
      after: async (p) => {
        await p.waitForTimeout(300);
        await text('Gallery access saved.')(p).waitFor();
      },
      show: text('Client access'),
      lens: css('label:has-text("jonah.chen@example.com")'),
      tag: 'Removed',
      title: 'Take it back *at once*',
      sub: 'The next request for a page or a photograph is refused.',
      kpi: ['Takes effect', 'Immediately'],
      card: ['Changed your mind?', 'Access ends with the next request.'],
      say: 'Changed your mind? Untick, save, and the very next request is refused.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs',
    lines: [102, 114],
    spotlight: '110-111',
    beside: 'assign',
    title: 'One list *is the truth*',
    flow: [['Angular', 'SessionPage'], ['API', 'Galleries'], ['Workflow', 'Assign']],
    note: 'Every photo request reads this same list. There is no cached copy to go stale.',
    say: 'The session keeps one list of clients. Every photo request reads that same list.',
  },
  outro: { title: 'Shared, *on purpose.*', say: 'You choose who sees what, and for how long.' },
  next: '12 · AI suggestions',
};

export const runCapture = (h) => captureJourney(h, film);
