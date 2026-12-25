import { callApi, captureJourney, css, signIn } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 17,
  slug: '17-read-about-the-studio',
  title: 'Read about the studio',
  app: 'api',
  headline: 'The people *behind the camera.*',
  lead: 'The studio’s story, what it believes, who will be there on the day, and how a session unfolds.',
  pills: ['Server-rendered', 'Active photographers', 'Three clear steps'],
  say: 'You are about to invite someone into an important day. It helps to know who they are.',
  prepare: async (_, c) => {
    await signIn(c);
    for (const name of ['Quinntyne Brown', 'Maya Baptiste'])
      await callApi(c, 'POST', '/api/admin/photographers', { name, active: true });
    await callApi(c, 'POST', '/api/admin/photographers', { name: 'Former Colleague', active: false });
    await c.ctx.clearCookies();
  },
  steps: [
    {
      id: 'welcome',
      chapter: 'Welcome',
      open: '/about',
      lens: css('.marketing-hero-meta span >> nth=0'),
      tag: 'Since then',
      title: 'Meet *the studio*',
      sub: 'A short introduction the studio can publish and update.',
      kpi: ['Based in', 'Toronto'],
      say: 'A small Toronto studio, making photographs since twenty eighteen. That is the short version.',
    },
    {
      id: 'story',
      chapter: 'Story',
      url: '/about',
      show: css('.story__body p'),
      title: 'Read *how it started*',
      sub: 'One borrowed camera, one backyard wedding, a lot of listening.',
      kpi: ['Began with', 'One favour'],
      card: ['How it began', 'One camera, one favour, one wedding.'],
      say: 'The longer version starts with a borrowed camera, and a friend’s backyard wedding.',
    },
    {
      id: 'people',
      chapter: 'People',
      url: '/about',
      show: css('.team-grid'),
      lens: css('.team-card h3'),
      tag: 'Founder',
      title: 'See *who will be there*',
      sub: 'Only photographers who are active today appear here.',
      kpi: ['Team', 'Two active'],
      card: ['Behind the camera', 'The people working here today.'],
      say: 'These are the photographers working with the studio today. When the team changes, so does this page.',
    },
    {
      id: 'steps',
      chapter: 'Steps',
      url: '/about',
      show: css('.steps >> nth=1'),
      title: 'Know *what happens next*',
      sub: 'A conversation, a session, and then your gallery.',
      kpi: ['Session', 'Three steps'],
      card: ['Hello to gallery', 'Three steps, no mystery.'],
      say: 'A conversation, a session, and then your gallery. Three steps, and no mystery.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Presentation/GetAboutPageHandler.cs',
    lines: [10, 22],
    spotlight: '16-17',
    beside: 'people',
    title: 'The team page *writes itself*',
    flow: [['Razor', '/about'], ['MediatR', 'GetAboutPage'], ['Store', 'Photographer']],
    note: 'Active photographers, in the order they joined.',
    say: 'The page asks for active photographers, in the order they joined. There is no second list to maintain.',
  },
  outro: { title: 'Now you know *who is calling.*', say: 'A story, a team, and a warm place to say hello.' },
  next: '18 · Blog',
};

export const runCapture = (h) => captureJourney(h, film);
