import { button, captureJourney, field, fill, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 8,
  slug: '08-manage-photography-sessions',
  title: 'Manage photography sessions',
  app: 'admin',
  headline: 'Every session, *from the first plan.*',
  lead: 'Create a session, give it a time and a photographer, and let the schedule refuse a double booking.',
  pills: ['Toronto time', 'Conflict-checked', 'Anchors every upload'],
  say: 'Everything the studio does hangs off one record: the session. Let us create one.',
  steps: [
    {
      id: 'list',
      chapter: 'Sessions',
      open: '/sessions',
      click: button('Add session'),
      after: (p) => field('Name')(p).waitFor(),
      title: 'Start *a new session*',
      sub: 'Every past and future session, in one list.',
      kpi: ['Workspace', 'Sessions'],
      card: ['One list', 'Every session, planned or delivered.'],
      say: 'The workspace opens on your sessions. Add a new one, and a short form appears.',
    },
    {
      id: 'plan',
      chapter: 'Plan',
      url: '/sessions',
      before: async (p) => {
        await fill(p, {
          Name: 'Chen and Alvarez wedding',
          'Start date and time': '2027-06-19T10:00',
          'End date and time': '2027-06-19T18:00',
        });
        await field('Photography service')(p).selectOption('Wedding');
      },
      click: field('Photographer'),
      act: (p) => field('Photographer')(p).selectOption('photographer-1'),
      lens: field('Photographer'),
      tag: 'Assigned',
      title: 'Set *time and photographer*',
      sub: 'Service, start and end in Toronto time, and who will be there.',
      kpi: ['Coverage', '8 hours'],
      say: 'Name it, choose the service, set the hours in Toronto time, and assign a photographer.',
    },
    {
      id: 'conflict',
      chapter: 'Conflict',
      url: '/sessions',
      before: (_, c) =>
        void c.fx.failures.set('catalog.save', { status: 409, message: 'Photographer cannot accommodate this interval.' }),
      click: button('Save'),
      after: (p) => text(/cannot accommodate/)(p).waitFor(),
      show: text(/cannot accommodate/),
      lens: text(/cannot accommodate/),
      tag: 'Conflict',
      title: 'No *double booking*',
      sub: 'If the photographer is unavailable, nothing is saved and the draft stays.',
      kpi: ['Saved', 'Not yet'],
      card: ['No double booking', 'The schedule has the last word.'],
      say: 'If that photographer is already committed, the save is refused, and your draft stays put.',
    },
    {
      id: 'saved',
      chapter: 'Saved',
      url: '/sessions',
      before: async (p, c) => {
        c.fx.failures.delete('catalog.save');
        await field('Photographer')(p).selectOption('photographer-2');
      },
      click: button('Save'),
      after: (p) => text('Chen and Alvarez wedding')(p).waitFor(),
      title: 'Assign another, *and save*',
      sub: 'The session joins the list, ready for uploads and clients.',
      kpi: ['Photographer', 'Maya Baptiste'],
      card: ['Ready to go', 'Uploads and clients attach here.'],
      say: 'Choose someone who is free, save again, and the session is on the books.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs',
    lines: [209, 224],
    spotlight: '218-223',
    beside: 'conflict',
    title: 'Checked *as it saves*',
    flow: [['Angular', 'CatalogPage'], ['API', 'Session'], ['Rule', 'Availability']],
    note: 'Availability is read inside the same transaction as the save.',
    say: 'Availability is checked inside the same transaction that saves the session, so two bookings cannot race.',
  },
  outro: { title: 'Planned once, *trusted after.*', say: 'One record, with everything else built around it.' },
  next: '09 · Uploads',
};

export const runCapture = (h) => captureJourney(h, film);
