import { button, captureJourney, css, field, fill, text } from '../../../tools/video-record/journey.mjs';

const at = (name, i) => (p) => p.getByLabel(name, { exact: true }).nth(i);

const film = {
  n: 20,
  slug: '20-manage-photographers-and-schedules',
  title: 'Manage photographers and schedules',
  app: 'admin',
  headline: 'Who is free, *and when.*',
  lead: 'Keep the team list current, then set working hours, time off and travel buffers that quotes respect.',
  pills: ['Quarter-hour steps', 'Toronto time', 'Drives quote availability'],
  say: 'A photographer is currently available. For the site to say that, somebody has to tell it the truth.',
  steps: [
    {
      id: 'team',
      chapter: 'Team',
      open: '/photographers',
      click: css('.records__row:has-text("Maya Baptiste") a'),
      after: (p) => button('Add working interval')(p).waitFor(),
      title: 'Choose *a photographer*',
      sub: 'Each person on the team has their own schedule.',
      kpi: ['Team', 'Two active'],
      card: ['The whole team', 'One schedule for each person.'],
      say: 'Here is the team. Open a schedule, and set out when that person is working.',
    },
    {
      id: 'working',
      chapter: 'Working',
      url: '/schedule/photographer-2',
      click: button('Add working interval'),
      after: async (p) => {
        await at('Start date and time', 0)(p).fill('2027-06-19T08:00');
        await at('End date and time', 0)(p).fill('2027-06-19T20:00');
      },
      show: at('Start date and time', 0),
      lens: at('Start date and time', 0),
      tag: 'Working',
      title: 'Add *working hours*',
      sub: 'Toronto time, in fifteen-minute steps, daylight saving included.',
      kpi: ['Saturday', '8:00 to 20:00'],
      card: ['Working hours', 'Toronto time, to the quarter hour.'],
      say: 'Add a working interval. Times are in Toronto, in quarter hours, daylight saving included.',
    },
    {
      id: 'buffers',
      chapter: 'Buffers',
      url: '/schedule/photographer-2',
      click: button('Add unavailable interval'),
      after: async (p) => {
        await at('Start date and time', 1)(p).fill('2027-06-19T12:00');
        await at('End date and time', 1)(p).fill('2027-06-19T13:00');
        await fill(p, { 'Minutes before': '45', 'Minutes after': '45' });
      },
      show: field('Minutes before'),
      lens: field('Minutes before'),
      tag: 'Travel time',
      title: 'Block time, *add breathing room*',
      sub: 'Unavailable hours, plus a travel buffer around every session.',
      kpi: ['Buffer', '45 minutes'],
      card: ['Breathing room', 'Travel time either side of a session.'],
      say: 'Block out the hours they are away, and add travel time before and after every session.',
    },
    {
      id: 'save',
      chapter: 'Save',
      url: '/schedule/photographer-2',
      click: button('Save'),
      after: (p) => text('Saved successfully.')(p).waitFor(),
      show: text('Saved successfully.'),
      title: 'Save, *and quotes know*',
      sub: 'A schedule that would break an assigned session is refused.',
      kpi: ['Conflicts', 'Refused'],
      say: 'Save it, and quotes follow this schedule. If it clashes with a booked session, it is refused.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Scheduling/Scheduling.cs',
    lines: [94, 113],
    spotlight: '101-104',
    beside: 'buffers',
    title: 'Does it *really fit?*',
    flow: [['Angular', 'SettingsPage'], ['API', 'Schedules'], ['Rule', 'Fits']],
    note: 'Buffers are added first. Then working hours, time off, and other sessions.',
    say: 'Add the buffers, then ask three things: inside working hours, clear of time off, and clear of other sessions.',
  },
  outro: { title: 'Availability *you can trust.*', say: 'When the site says available, it means it.' },
  next: '21 · Studios',
};

export const runCapture = (h) => captureJourney(h, film);
