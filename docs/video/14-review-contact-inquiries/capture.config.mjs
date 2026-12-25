import { button, captureJourney, css, text } from '../../../tools/video-record/journey.mjs';

const inquiry = (n, name, interest, message, submittedAt, state = 'Submitted') => ({
  id: `inquiry-${n}`,
  version: 1,
  reference: `QB-IN-${n}`,
  name,
  email: `${name.toLowerCase().replace(/ /g, '.')}@example.com`,
  phone: n % 2 ? '416 555 0167' : null,
  interest,
  message,
  consentAt: submittedAt,
  submittedAt,
  state,
  reviewedBy: state === 'Reviewed' ? 'administrator-a' : null,
  reviewedAt: state === 'Reviewed' ? '2026-12-18T16:00:00Z' : null,
});

const film = {
  n: 14,
  slug: '14-review-contact-inquiries',
  title: 'Review contact inquiries',
  app: 'admin',
  headline: 'Every hello, *answered.*',
  lead: 'Messages from the contact page land in one inbox, newest first, ready for a personal reply.',
  pills: ['Newest first', 'Shown as plain text', 'Reviewer recorded'],
  say: 'Someone wrote to the studio last night. This inbox makes sure nobody forgets.',
  seed: (fx) => {
    fx.records.inquiries = [
      inquiry(1043, 'Priya Raman', 'Wedding', 'We are planning a <b>very small</b> wedding in October. Are you free on the 16th?', '2026-12-23T22:15:00Z'),
      inquiry(1042, 'Amara Okafor', 'FamilyPortrait', 'We would love relaxed family portraits this spring.', '2026-12-21T14:05:00Z'),
      inquiry(1041, 'Daniel Osei', 'Headshot', 'Six headshots for our new office.', '2026-12-17T18:40:00Z', 'Reviewed'),
    ];
    fx.operations.set('inquiry.review', (id) =>
      fx.save('inquiries', {
        ...fx.records.inquiries.find((row) => row.id === id),
        state: 'Reviewed',
        reviewedBy: 'administrator-a',
        reviewedAt: '2026-12-24T14:30:00Z',
      }),
    );
  },
  steps: [
    {
      id: 'inbox',
      chapter: 'Inbox',
      open: '/inquiries',
      show: css('.records__row >> nth=0'),
      lens: css('.records__row >> nth=0 >> .records__detail'),
      tag: 'Newest',
      title: 'Newest *at the top*',
      sub: 'Name, interest, date and reference, at a glance.',
      kpi: ['Waiting', 'Two'],
      card: ['One inbox', 'Newest first, nothing buried.'],
      say: 'The newest message sits at the top, with a name, an interest, and a reference.',
    },
    {
      id: 'read',
      chapter: 'Read',
      url: '/inquiries',
      click: button('Open inquiry'),
      after: (p) => css('dt:has-text("Message")')(p).waitFor(),
      show: css('.detail-list__row:has-text("Message") dd'),
      lens: css('.detail-list__row:has-text("Message") dd'),
      tag: 'Plain text',
      title: 'Read it *as written*',
      sub: 'Any markup in a message is shown as text, never run.',
      kpi: ['Rendered as', 'Text'],
      card: ['Safe to open', 'Markup is displayed, never executed.'],
      say: 'Open it and read. Even if a message contains markup, it is shown as text, and never runs.',
    },
    {
      id: 'review',
      chapter: 'Review',
      url: '/inquiries',
      click: button('Mark reviewed'),
      after: (p) => text('Looked at, and noted.')(p).waitFor(),
      show: text('Looked at, and noted.'),
      lens: text('Looked at, and noted.'),
      tag: 'Recorded',
      title: 'Reply, then *mark it done*',
      sub: 'You reply from your own mailbox. The studio keeps the record.',
      kpi: ['Replies from', 'Your mailbox'],
      card: ['Looked at, and noted', 'Who, and exactly when.'],
      say: 'Reply from your own mailbox, then mark it reviewed, so the whole team knows it is handled.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Inquiries/ReviewInquiryHandler.cs',
    lines: [11, 25],
    spotlight: '18-21',
    beside: 'review',
    title: 'The message *never changes*',
    flow: [['Angular', 'InquiryInbox'], ['MediatR', 'ReviewInquiry'], ['Store', 'Inquiry']],
    note: 'An expected version stops two people reviewing over each other.',
    say: 'The handler sets the state, the reviewer, and the time. The message itself is never touched.',
  },
  outro: { title: 'Nobody *left waiting.*', say: 'Every hello gets seen.' },
  next: '15 · Promotions',
};

export const runCapture = (h) => captureJourney(h, film);
