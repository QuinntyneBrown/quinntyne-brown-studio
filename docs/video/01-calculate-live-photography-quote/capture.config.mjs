import { button, captureJourney, css, field, fill } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 1,
  slug: '01-calculate-live-photography-quote',
  title: 'Calculate a live photography quote',
  app: 'marketing',
  headline: 'A price you can *see forming.*',
  lead: 'Describe the day and the estimate itemizes itself: hours, travel, extras, and the best discount you qualify for.',
  pills: ['Live CAD estimate', 'Largest discount wins', 'Indicative availability'],
  say: 'How much will your photographs cost? Tell the studio about your day, and watch the answer build itself.',
  steps: [
    {
      id: 'occasion',
      chapter: 'Occasion',
      open: '/quote',
      before: async (p) => {
        await field('Photography service')(p).selectOption('Wedding');
        await fill(p, {
          'Session date': '2027-06-19',
          'End date': '2027-06-19',
          'Start time': '10:00',
          'End time': '18:00',
        });
      },
      show: field('Start time'),
      lens: field('Session date'),
      tag: 'Toronto time',
      title: 'Start with *the occasion*',
      sub: 'Service, date and hours, in quarter-hour steps.',
      kpi: ['Coverage', '8 hours'],
      say: 'Start with the occasion. A wedding in June, from ten in the morning until six at night.',
    },
    {
      id: 'places',
      chapter: 'Places',
      url: '/quote',
      before: async (p) => {
        await field('Address')(p).fill('St. Lawrence Hall, Toronto');
        await button('Find address')(p).click();
        await css('.quote__candidate')(p).waitFor();
      },
      click: css('.quote__candidate'),
      after: (p) => css('[data-testid=quote-total]')(p).waitFor(),
      show: field('Parking (CAD)'),
      callout: ['Routed distance', 'Studio base, to each stop, and back'],
      title: 'Add *the places*',
      sub: 'Pick a resolved address and the first estimate appears.',
      kpi: ['Travel', 'Per kilometre'],
      card: ['Real places', 'Addresses resolve before they are priced.'],
      say: 'Add the places. Travel is priced from the studio base, to every stop, and home again.',
    },
    {
      id: 'details',
      chapter: 'Details',
      url: '/quote',
      before: async (p) => {
        await fill(p, { Assistants: '1', 'Equipment rental units': '2', Lunches: '3' });
        await css('.price__line:has-text("Lunches")')(p).waitFor();
      },
      show: css('[data-testid=quote-total]'),
      lens: css('.price__line:has-text("Equipment") span:last-child'),
      tag: 'Itemized',
      title: 'Shape *the details*',
      sub: 'Assistants, equipment and lunches each get their own line.',
      kpi: ['Estimate', 'Itemized'],
      card: ['Every line shown', 'Nothing hides inside a single number.'],
      say: 'Shape the details. Assistants, equipment, even lunch: each one becomes its own line.',
    },
    {
      id: 'discount',
      chapter: 'Discount',
      url: '/quote',
      click: field('Discount code'),
      act: async (p) => {
        await field('Discount code')(p).fill('AUTUMN26');
        await css('.price__line:has-text("Discount code")')(p).waitFor();
      },
      show: css('.price__line:has-text("Discount code")'),
      lens: css('.price__line:has-text("Discount code") span:last-child'),
      tag: 'Best discount',
      title: 'Let the *best discount* win',
      sub: 'Code, advance booking and weekday rules compete. The largest applies.',
      kpi: ['Applied', '15% off'],
      card: ['Best offer wins', 'The largest eligible discount, automatically.'],
      say: 'Booking early already earned ten percent. This code is worth fifteen, so the better one wins.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Domain/Policies/DiscountPolicy.cs',
    lines: [34, 48],
    spotlight: '38',
    beside: 'discount',
    title: 'One rule: *the largest*',
    flow: [['Angular', 'QuoteEditor'], ['MediatR', 'CalculateQuote'], ['Domain', 'DiscountPolicy']],
    note: 'Discounts never stack: order by percentage, take the first.',
    say: 'Behind it, one line of domain code. Order the candidates by percentage, and take the first.',
  },
  outro: {
    title: 'Clarity, *before you commit.*',
    say: 'An honest estimate, before anyone picks up the phone.',
  },
  next: '02 · Portfolio',
};

export const runCapture = (h) => captureJourney(h, film);
