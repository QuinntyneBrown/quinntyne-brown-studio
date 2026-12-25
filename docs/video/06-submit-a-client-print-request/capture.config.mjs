import { button, captureJourney, field, text } from '../../../tools/video-record/journey.mjs';

const priced = (fx, input) => {
  const lines = input.lines.map((line) => {
    const option = fx.records['print-options'].find((o) => o.id === line.optionId);
    const { name, dimensions, finish, unitPrice, version } = option;
    const amount = (Number(unitPrice) * line.quantity).toFixed(2);
    return { ...line, name, dimensions, finish, unitPrice, optionRevision: version, amount };
  });
  const total = lines.reduce((sum, line) => sum + Number(line.amount), 0).toFixed(2);
  return { lines, total };
};
const quantity = (p) => p.getByLabel('Quantity', { exact: true }).nth(1);

const film = {
  n: 6,
  slug: '06-submit-a-client-print-request',
  title: 'Submit a client print request',
  app: 'client',
  headline: 'Made *to be held.*',
  lead: 'Choose photographs, sizes and quantities, see the exact price, and send the studio a print request.',
  pills: ['Priced by the server', 'CAD, itemized', 'No payment taken'],
  say: 'A photograph on a screen is lovely. A photograph on the wall is something else.',
  seed: (fx) => {
    fx.operations.set('print-request.preview', (input) => ({ inputRevision: input.inputRevision, ...priced(fx, input) }));
    fx.operations.set('print-request.submit', (input) => ({ id: '7c1f0a52-3b7e-4d16-9a55-0e2f6b8d4c31', version: 1, state: 'Submitted', ...priced(fx, input) }));
  },
  steps: [
    {
      id: 'choose',
      chapter: 'Choose',
      open: '/prints',
      before: (p) => field('Select okafor-01.jpg')(p).check(),
      click: field('Select okafor-03.jpg'),
      title: 'Choose *your favourites*',
      sub: 'Pick from every session you have been given.',
      kpi: ['Selected', 'Two frames'],
      card: ['Your favourites', 'Chosen from your own sessions.'],
      say: 'Choose your favourites, from any session the studio has shared with you.',
    },
    {
      id: 'review',
      chapter: 'Options',
      url: '/prints',
      click: button('Review print options'),
      after: async (p) => {
        await p.getByRole('combobox', { name: 'Print option' }).nth(1).selectOption('print-2');
        await quantity(p).fill('2');
        await text('Current total: 285.00 CAD')(p).waitFor();
      },
      show: quantity,
      lens: quantity,
      tag: 'Quantity',
      title: 'Pick *size and quantity*',
      sub: 'Every line is priced from the studio’s current print list.',
      kpi: ['Prices', 'Always current'],
      card: ['Sizes that suit', 'One print list, always up to date.'],
      say: 'Pick a size and a quantity for each one. Every change is priced again, straight away.',
    },
    {
      id: 'submit',
      chapter: 'Submit',
      url: '/prints',
      before: (p) => field('Notes (optional)')(p).fill('Could the 16 × 20 be framed in oak?'),
      click: button('Submit print request'),
      after: (p) => text(/Request reference/)(p).waitFor(),
      lens: text(/Request reference/),
      tag: 'Reference',
      title: 'Send it *to the studio*',
      sub: 'The studio reviews the request. No payment is taken here.',
      kpi: ['Total', '285.00 CAD'],
      card: ['On its way', 'A reference, and a real person reviewing it.'],
      say: 'Add a note, and send it. You get a reference, and the studio takes it from there.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs',
    lines: [241, 262],
    spotlight: '253-257',
    beside: 'review',
    title: 'The server *sets the price*',
    flow: [['Angular', 'ClientPage'], ['API', 'PrintRequests'], ['Workflow', 'Submit']],
    note: 'Lines are priced again at submission; a repeated key returns the first request.',
    say: 'On submit, the server prices every line again. And if you click twice, you still get one request.',
  },
  outro: { title: 'From screen, *to wall.*', say: 'Chosen by you, reviewed by the studio.' },
  next: '07 · Albums',
};

export const runCapture = (h) => captureJourney(h, film);
