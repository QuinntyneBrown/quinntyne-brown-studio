import { callApi, captureJourney, css, signIn, text } from '../../../tools/video-record/journey.mjs';

const film = {
  n: 3,
  slug: '03-send-a-contact-inquiry',
  title: 'Send a contact inquiry',
  app: 'api',
  headline: 'Say hello, *simply.*',
  lead: 'A server-rendered contact page with real studio details, honest validation, and a reference you can keep.',
  pills: ['Works without script', 'Validated on the server', 'Reference returned'],
  say: 'Sometimes you just want to ask a question. This page makes that easy, even without any script running.',
  prepare: async (_, c) => {
    await signIn(c);
    await callApi(c, 'POST', '/api/admin/studios', {
      name: 'Junction studio',
      hourlyFee: 65,
      enabled: true,
      isBase: true,
      resolvedAddress: { label: '2 Junction Road, Toronto', latitude: 43.6655, longitude: -79.4654 },
    });
    await callApi(c, 'PUT', '/api/admin/studio-details', {
      email: 'hello@quinntynebrown.example',
      phone: '416 555 0142',
      hours: 'Monday – Saturday · 09:00 – 18:00',
      replyNote: 'Within two working days.',
      expectedVersion: 0,
    });
    await c.ctx.clearCookies();
  },
  steps: [
    {
      id: 'details',
      chapter: 'Details',
      open: '/contact',
      show: css('.contact-card'),
      lens: css('.detail-list__row:has-text("Replies") dd'),
      tag: 'Reply time',
      title: 'Know *who you are writing to*',
      sub: 'Email, phone, address, hours and a typical reply time.',
      kpi: ['Studio', 'Junction'],
      card: ['Real details', 'Kept current by the studio itself.'],
      say: 'Start with the essentials: where the studio is, when it is open, and how soon it replies.',
    },
    {
      id: 'mistake',
      chapter: 'Validation',
      url: '/contact',
      before: async (p) => {
        await css('[name=name]')(p).fill('Amara Okafor');
        await css('[name=message]')(p).fill('We would love relaxed family portraits this spring, somewhere with trees.');
      },
      click: css('button:has-text("Send your message")'),
      after: (p) => css('.marketing-notice-error')(p).waitFor(),
      show: css('.marketing-notice-error'),
      lens: css('[name=email] ~ *'),
      tag: 'Fix this',
      title: 'Forget something? *Nothing is lost*',
      sub: 'The page names the missing field and keeps every word you typed.',
      kpi: ['Sent', 'Not yet'],
      card: ['Kind mistakes', 'Your words stay exactly where they were.'],
      say: 'Miss the email address, and nothing is sent. The page shows what to fix, and keeps what you wrote.',
    },
    {
      id: 'send',
      chapter: 'Send',
      url: '/contact',
      before: async (p) => {
        await css('[name=email]')(p).fill('amara.okafor@example.com');
        await css('[name=interest]')(p).selectOption('FamilyPortrait');
        await css('[name=consent]')(p).check();
      },
      click: css('button:has-text("Send your message")'),
      after: (p) => css('.marketing-notice-success')(p).waitFor(),
      show: css('.marketing-notice-success'),
      lens: css('.marketing-notice-success strong'),
      tag: 'Reference',
      title: 'Send, and *keep the reference*',
      sub: 'The message is stored and a confirmation reference comes back.',
      kpi: ['Commitment', 'No booking'],
      card: ['A reference to keep', 'No payment, and no booking made.'],
      say: 'Complete it, send it, and a reference comes back. No payment, and no booking.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Inquiries/SubmitInquiryHandler.cs',
    lines: [36, 58],
    spotlight: '47-57',
    beside: 'send',
    title: 'Saved and *announced together*',
    flow: [['Razor', '/contact'], ['MediatR', 'SubmitInquiry'], ['Outbox', 'EmailQueue']],
    note: 'The inquiry and its notification commit in one transaction.',
    say: 'The message and its email notification are saved in the same transaction, so neither exists without the other.',
  },
  outro: { title: 'Heard, *and on record.*', say: 'A simple hello, safely received.' },
  next: '04 · Sign in',
};

export const runCapture = (h) => captureJourney(h, film);
