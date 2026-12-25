import { button, captureJourney, css, field, fill, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 4,
  slug: '04-sign-in-and-recover-account-access',
  title: 'Sign in and recover account access',
  app: 'client',
  headline: 'Your photographs, *behind your name.*',
  lead: 'Accept an invitation, sign in, or recover a password, without the site ever revealing who has an account.',
  pills: ['Single-use invitations', 'Role-checked cookies', 'Account-neutral recovery'],
  say: 'Private photographs need a private door. Here is how a client gets in, and gets back in.',
  seed: (fx) => {
    fx.authenticated = false;
    fx.operations.set('auth.acceptInvitation', () => {
      fx.authenticated = true;
    });
  },
  steps: [
    {
      id: 'invitation',
      chapter: 'Invitation',
      open: '/accept-invitation?token=film',
      url: '/accept-invitation',
      before: (p) => field('Password')(p).fill('Portraits-2026!'),
      click: button('Save password'),
      after: (p) => css('.client-card')(p).waitFor(),
      title: 'Accept *the invitation*',
      sub: 'Choose a password and the collection opens.',
      kpi: ['Link', 'Single use'],
      card: ['Invited, not registered', 'One link, one use, one day.'],
      say: 'It starts with an invitation. Choose a password, and your collection opens right away.',
    },
    {
      id: 'sign-in',
      chapter: 'Sign in',
      url: '/login',
      before: async (p, c) => {
        c.fx.authenticated = false;
        await p.goto(`${c.origin}/login`, { waitUntil: 'networkidle' });
        await fill(p, { Email: 'amara.okafor@example.com', Password: 'Portraits-2026!' });
      },
      click: css('form button'),
      after: (p) => css('.client-card')(p).waitFor(),
      title: 'Come back *any time*',
      sub: 'Email and password, then straight to your sessions.',
      kpi: ['Lands on', 'Your sessions'],
      card: ['Welcome back', 'Straight to your own sessions.'],
      say: 'Next time, an email and a password are enough to pick up where you left off.',
    },
    {
      id: 'recovery',
      chapter: 'Recovery',
      url: '/forgot-password',
      before: async (p, c) => {
        c.fx.authenticated = false;
        await p.goto(`${c.origin}/forgot-password`, { waitUntil: 'networkidle' });
        await field('Email')(p).fill('amara.okafor@example.com');
      },
      click: button('Send recovery instructions'),
      after: (p) => text(/If the account is eligible/)(p).waitFor(),
      lens: text(/If the account is eligible/),
      tag: 'Same for everyone',
      title: 'Forgotten it? *No secrets told*',
      sub: 'The answer is identical whether or not the account exists.',
      kpi: ['Reveals', 'Nothing'],
      card: ['Neutral recovery', 'The reply never confirms an account.'],
      say: 'Forgot the password? The reply is the same for every address, so nobody can fish for accounts.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Infrastructure/Identity/IdentityAccounts.cs',
    lines: [120, 134],
    spotlight: '130-131',
    beside: 'invitation',
    title: 'Used once, *or expired*',
    flow: [['Angular', 'LoginPage'], ['API', 'AuthController'], ['Identity', 'Accept']],
    note: 'A missing, used, or expired token gets one identical answer.',
    say: 'Missing, already used, or expired: every bad link gets the same refusal.',
  },
  outro: { title: 'Easy for you, *closed to others.*', say: 'One private door, and only you hold the key.' },
  next: '05 · Galleries',
};

export const runCapture = (h) => captureJourney(h, film);
