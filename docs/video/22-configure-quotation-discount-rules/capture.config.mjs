import { button, captureJourney, field, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 22,
  slug: '22-configure-quotation-discount-rules',
  title: 'Configure quotation discount rules',
  app: 'admin',
  headline: 'Generous, *by the rules.*',
  lead: 'Reward early bookings and quiet weekdays, add seasonal codes, and let the best single offer apply.',
  pills: ['Advance booking', 'Slow weekdays', 'Seasonal codes'],
  say: 'A discount should feel generous, and never surprise the person running the studio.',
  steps: [
    {
      id: 'advance',
      chapter: 'Early',
      open: '/discounts',
      click: field('Days in advance'),
      act: (p) => field('Days in advance')(p).fill('90'),
      lens: field('Days in advance'),
      tag: 'Days ahead',
      title: 'Reward *booking early*',
      sub: 'Choose how far ahead counts, and what it is worth.',
      kpi: ['90 days', '10% off'],
      card: ['Early birds', 'Plan ahead, and pay a little less.'],
      say: 'Start with early birds. Book ninety days ahead, and ten percent comes off.',
    },
    {
      id: 'weekday',
      chapter: 'Weekdays',
      url: '/discounts',
      before: async (p) => {
        await field('Enable weekday discount')(p).check();
        await field('Weekday percentage')(p).fill('5');
        await field('Tuesday')(p).check();
      },
      click: field('Wednesday'),
      title: 'Fill *the quiet days*',
      sub: 'Pick the weekdays that could use a little encouragement.',
      kpi: ['Midweek', '5% off'],
      card: ['Quiet days', 'A small nudge toward midweek.'],
      say: 'Then the quiet days. Tuesdays and Wednesdays get five percent.',
    },
    {
      id: 'code',
      chapter: 'Codes',
      url: '/discounts',
      click: button('Add code'),
      after: async (p) => {
        await p.getByLabel('Code', { exact: true }).nth(1).waitFor();
        const last = (name) => p.getByLabel(name, { exact: true }).last();
        await last('Code').fill('SPRING27');
        await last('Percentage').fill('12');
        await last('Valid from').fill('2027-03-01');
        await last('Valid through').fill('2027-05-31');
        await last('Enabled').check();
      },
      show: (p) => p.getByLabel('Code', { exact: true }).last(),
      lens: (p) => p.getByLabel('Code', { exact: true }).last(),
      tag: 'New code',
      title: 'Add *a seasonal code*',
      sub: 'A code, a percentage, and optional first and last days.',
      kpi: ['Spring', '12% off'],
      card: ['Seasonal codes', 'They start and stop by themselves.'],
      say: 'Add a code for spring, with a first day and a last day, so it retires itself.',
    },
    {
      id: 'save',
      chapter: 'Save',
      url: '/discounts',
      click: button('Save'),
      after: (p) => text('Saved successfully.')(p).waitFor(),
      show: text('Saved successfully.'),
      title: 'Save *all three*',
      sub: 'Discounts never stack. The single largest one applies.',
      kpi: ['Applied', 'Largest only'],
      say: 'Save them together. They never add up; the visitor simply gets the best one.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs',
    lines: [178, 197],
    spotlight: '191-196',
    beside: 'code',
    title: 'Tidy codes, *no duplicates*',
    flow: [['Angular', 'SettingsPage'], ['API', 'Discounts'], ['Catalog', 'Validate']],
    note: 'Codes are trimmed, upper-cased, and must be unique.',
    say: 'Codes are trimmed and upper cased, and duplicates are refused, so typing it in lower case still works.',
  },
  outro: { title: 'Kind to clients, *clear to you.*', say: 'Three simple rules, and one fair result.' },
  next: '23 · Print options',
};

export const runCapture = (h) => captureJourney(h, film);
