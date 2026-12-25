import { button, captureJourney, field } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 7,
  slug: '07-create-and-edit-client-albums',
  title: 'Create and edit client albums',
  app: 'client',
  headline: 'Tell it *in your order.*',
  lead: 'Clients gather photographs into named albums, arrange them, and come back to change their minds.',
  pills: ['Named albums', 'Your own order', 'Edit any time'],
  say: 'A session has dozens of photographs. An album has the few that tell your story.',
  steps: [
    {
      id: 'create',
      chapter: 'Create',
      open: '/albums',
      click: button('Create album'),
      after: async (p) => {
        await field('Album name')(p).fill('Wall gallery');
      },
      show: field('Album name'),
      lens: field('Album name'),
      tag: 'Your title',
      title: 'Give it *a name*',
      sub: 'A new album starts with a title of your choosing.',
      kpi: ['Album', 'Wall gallery'],
      say: 'Create an album, and give it a name. This one is headed for the wall.',
    },
    {
      id: 'select',
      chapter: 'Select',
      url: '/albums',
      before: async (p) => {
        await field('Select okafor-02.jpg')(p).check();
        await field('Select okafor-04.jpg')(p).check();
      },
      click: field('Select okafor-05.jpg'),
      title: 'Gather *the ones you love*',
      sub: 'Choose from every photograph shared with you.',
      kpi: ['Chosen', 'Three'],
      card: ['Your selection', 'Gathered from every session.'],
      say: 'Select the ones you love, from anything the studio has shared with you.',
    },
    {
      id: 'arrange',
      chapter: 'Arrange',
      url: '/albums',
      click: button('Move okafor-05.jpg earlier'),
      title: 'Put them *in order*',
      sub: 'Move a photograph earlier or later until it feels right.',
      kpi: ['Order', 'Yours'],
      card: ['Your order', 'Earlier, later, until it is right.'],
      say: 'Then arrange them. Earlier, later, until the story reads the way you remember it.',
    },
    {
      id: 'save',
      chapter: 'Save',
      url: '/albums',
      click: button('Save album'),
      after: (p) => button('Edit album')(p).waitFor(),
      title: 'Save, and *return any time*',
      sub: 'The finished album keeps its order, ready to edit again.',
      kpi: ['Status', 'Saved'],
      card: ['Always editable', 'Rename, reorder, or add another.'],
      say: 'Save it, and the album is yours, in exactly that order, ready to edit whenever you like.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs',
    lines: [168, 195],
    spotlight: '184-193',
    beside: 'save',
    title: 'Lost access, *kept place*',
    flow: [['Angular', 'AlbumEditor'], ['API', 'Albums'], ['Workflow', 'Albums']],
    note: 'An unavailable photograph leaves a placeholder, so the order survives.',
    say: 'If a photograph is ever withdrawn, a placeholder keeps its spot, so the order survives.',
  },
  outro: { title: 'Your story, *your order.*', say: 'A few photographs, in the order only you would choose.' },
  next: '08 · Sessions',
};

export const runCapture = (h) => captureJourney(h, film);
