import { button, captureJourney, field, text } from '../../../tools/video-record/journey.mjs';

const finding = (criterion, outcome, explanation) => ({ criterion, outcome, explanation });
const reviewed = (photoId, recommendation, findings) => ({
  id: `job-${photoId}`,
  photoId,
  state: 'Succeeded',
  error: null,
  result: { photoId, modelVersion: 'sample-model', promptVersion: 'rubric-v1', recommendation, findings },
});

const film = {
  n: 12,
  slug: '12-get-azure-ai-photo-suggestions',
  title: 'Get Azure AI photo suggestions',
  app: 'admin',
  headline: 'A second opinion, *never the final one.*',
  lead: 'Ask Azure AI about sharpness, exposure and closed eyes. It advises. It never selects or publishes.',
  pills: ['Advisory only', 'Model and prompt shown', 'Retry failures'],
  say: 'Hundreds of frames, and one tired pair of eyes. A second opinion can help.',
  seed: (fx) => {
    let batch;
    const good = reviewed('photo-1', 'Promising', [
      finding('sharpness', 'Promising', 'The subject is in focus.'),
      finding('exposure', 'Promising', 'Highlights keep their detail.'),
      finding('closed-eyes', 'Promising', 'No closed eyes were found.'),
    ]);
    const third = reviewed('photo-3', 'Review closely', [
      finding('sharpness', 'Promising', 'The subject is in focus.'),
      finding('exposure', 'Uncertain', 'The background is close to clipping.'),
      finding('closed-eyes', 'Promising', 'No closed eyes were found.'),
    ]);
    fx.operations.set('analysis.start', () => {
      batch = {
        id: 'analysis-1',
        sessionId: 'session-okafor',
        photos: [good, { id: 'job-photo-3', photoId: 'photo-3', state: 'Failed', error: 'The analysis service did not respond.', result: null }],
      };
      return { id: batch.id };
    });
    fx.operations.set('analysis.get', () => batch);
    fx.operations.set('analysis.retry', () => {
      batch = { ...batch, id: 'analysis-2', photos: [third] };
      return { id: batch.id };
    });
  },
  steps: [
    {
      id: 'ask',
      chapter: 'Ask',
      open: '/sessions/session-okafor',
      before: async (p) => {
        await field('Select okafor-01.jpg')(p).check();
        await field('Select okafor-03.jpg')(p).check();
      },
      click: button('Suggest promising photos'),
      after: (p) => text('AI-generated guidance')(p).waitFor(),
      title: 'Ask about *a few frames*',
      sub: 'Select ready photographs and request suggestions.',
      kpi: ['Requested', 'By you'],
      card: ['Only when asked', 'You choose which frames are sent.'],
      say: 'Nothing is analysed until you ask. Select a few frames, and request suggestions.',
    },
    {
      id: 'findings',
      chapter: 'Findings',
      url: '/sessions/session-okafor',
      show: text(/^sharpness/),
      lens: text(/^sharpness/),
      tag: 'Why',
      title: 'Read *the reasons*',
      sub: 'Sharpness, exposure and closed eyes, each with an explanation.',
      kpi: ['Criteria', 'Three'],
      card: ['Reasons, not scores', 'Every finding explains itself.'],
      say: 'Each finding explains itself: sharpness, exposure, and closed eyes, with the model and prompt on record.',
    },
    {
      id: 'retry',
      chapter: 'Retry',
      url: '/sessions/session-okafor',
      click: button('Retry failed analysis'),
      after: (p) => text('Review closely')(p).waitFor(),
      show: text('Review closely'),
      lens: text('Review closely'),
      tag: 'Second try',
      title: 'A failure *blocks nothing*',
      sub: 'Retry the frames that failed. Manual review never stops.',
      kpi: ['Selected by AI', 'Nothing'],
      card: ['Still your call', 'It never selects, and never publishes.'],
      say: 'If one fails, retry just that one. And whatever it says, it never selects or publishes a photograph.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Photos/AnalysisWorkflows.cs',
    lines: [12, 32],
    spotlight: '22-26',
    beside: 'findings',
    title: 'Only *ready photographs*',
    flow: [['Angular', 'SessionPage'], ['API', 'Analysis'], ['Queue', 'Analysis job']],
    note: 'Each photograph is its own background job, so one failure stays small.',
    say: 'Each photograph becomes its own background job, and only ready photographs from this session qualify.',
  },
  outro: { title: 'Advice, *not orders.*', say: 'It offers an opinion. You make the choice.' },
  next: '13 · Print requests',
};

export const runCapture = (h) => captureJourney(h, film);
