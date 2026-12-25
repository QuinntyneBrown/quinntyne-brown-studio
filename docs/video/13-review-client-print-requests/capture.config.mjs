import { button, captureJourney, css, field, text } from '../../../tools/video-record/journey.mjs';

const lines = [
  { photoId: 'photo-1', optionId: 'print-1', optionRevision: 1, quantity: 1, name: 'Fine art print', dimensions: '8 × 10 in', finish: 'Matte', unitPrice: '45.00', amount: '45.00' },
  { photoId: 'photo-3', optionId: 'print-2', optionRevision: 1, quantity: 2, name: 'Gallery print', dimensions: '16 × 20 in', finish: 'Lustre', unitPrice: '120.00', amount: '240.00' },
];

const film = {
  n: 13,
  slug: '13-review-client-print-requests',
  title: 'Review client print requests',
  app: 'admin',
  headline: 'What they asked for, *exactly.*',
  lead: 'Every client print request in one inbox, with the price and options frozen as they were on the day.',
  pills: ['Filter by status', 'Frozen prices', 'Reviewer recorded'],
  say: 'A client has chosen their prints. Here is what the studio sees next.',
  seed: (fx) => {
    fx.records['print-requests'] = [
      { id: '7c1f0a52-3b7e-4d16-9a55-0e2f6b8d4c31', version: 1, clientId: 'client-a', lines, notes: 'Could the 16 × 20 be framed in oak?', total: '285.00', state: 'Submitted', reviewedBy: null, reviewedAt: null },
      { id: '1e8b7d40-92c5-4f0e-8a13-5d7c2b9f6a08', version: 2, clientId: 'client-b', lines: [lines[0]], notes: '', total: '45.00', state: 'Reviewed', reviewedBy: 'administrator-a', reviewedAt: '2026-12-02T15:00:00Z' },
    ];
  },
  steps: [
    {
      id: 'filter',
      chapter: 'Filter',
      open: '/print-requests',
      click: field('Request status'),
      act: async (p) => {
        await field('Request status')(p).selectOption('Submitted');
        await css('.records__row >> nth=1')(p).waitFor({ state: 'detached' });
      },
      title: 'See *what is waiting*',
      sub: 'Filter the inbox to requests nobody has reviewed yet.',
      kpi: ['Waiting', 'One request'],
      card: ['A clear inbox', 'Submitted, or already reviewed.'],
      say: 'Filter the inbox to what is still waiting. One request, two selections.',
    },
    {
      id: 'open',
      chapter: 'Open',
      url: '/print-requests',
      click: button('Open request'),
      after: (p) => text('Submitted request')(p).waitFor(),
      show: css('.price__line >> nth=1'),
      lens: css('.price__line >> nth=1 >> span >> nth=1'),
      tag: 'As submitted',
      title: 'Open *the details*',
      sub: 'Photographs, sizes, finishes, quantities and prices.',
      kpi: ['Total', '285.00 CAD'],
      card: ['Frozen on the day', 'Later price changes never touch it.'],
      say: 'Open it, and every size, finish, quantity, and price is there, just as the client submitted it.',
    },
    {
      id: 'review',
      chapter: 'Review',
      url: '/print-requests',
      before: async (p) => {
        await css('.price__total')(p).waitFor();
      },
      click: button('Mark reviewed'),
      after: (p) => p.waitForTimeout(500),
      title: 'Mark it *reviewed*',
      sub: 'The studio records who looked at it, and when.',
      kpi: ['Recorded', 'Who and when'],
      card: ['Accountable', 'Every review has a name and a time.'],
      say: 'Mark it reviewed, and the studio records who looked at it, and when.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs',
    lines: [266, 280],
    spotlight: '274-277',
    beside: 'review',
    title: 'Only the status *changes*',
    flow: [['Angular', 'PrintInbox'], ['API', 'PrintRequests'], ['Workflow', 'Review']],
    note: 'Three fields change. Lines and prices are never recalculated.',
    say: 'Review touches three fields: the state, the reviewer, and the time. The prices are never recalculated.',
  },
  outro: { title: 'Nothing lost *in translation.*', say: 'What the client asked for is what the studio sees.' },
  next: '14 · Inquiries',
};

export const runCapture = (h) => captureJourney(h, film);
