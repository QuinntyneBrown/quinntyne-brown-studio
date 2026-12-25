import { captureJourney, css, field, text } from '../../../tools/video-record/journey.mjs';

const files = ['okafor-01.jpg', 'okafor-02.cr3', 'okafor-03.nef', 'okafor-05.jpg', 'call-sheet.pdf'].map((name, i) => ({
  name,
  mimeType: 'application/octet-stream',
  buffer: Buffer.alloc(4096, i + 1),
}));
const choose = (p) => field('Select photos')(p).setInputFiles(files);

const film = {
  n: 9,
  slug: '09-upload-session-photos',
  title: 'Upload session photos',
  app: 'admin',
  headline: 'From the card, *to the studio.*',
  lead: 'Hand over a whole batch of JPEG and RAW files, watch each one report back, and resume if the connection drops.',
  pills: ['JPEG and camera RAW', 'Per-file progress', 'Resumable batches'],
  say: 'The shoot is done, and the memory card is full. Time to bring those files home.',
  seed: (fx) => {
    const ready = fx.photos['session-okafor'];
    fx.photos['session-okafor'] = [];
    let batch;
    let dropped = false;
    fx.operations.set('upload.create', (sessionId, manifest) => {
      batch = {
        id: 'batch-okafor',
        sessionId,
        files: manifest.map((file, i) => ({
          ...file,
          photoId: /^[a-f0-9]{64}$/i.test(file.sha256) ? `upload-${i}` : null,
          rejection: /^[a-f0-9]{64}$/i.test(file.sha256) ? null : 'Unsupported format.',
          state: 'Uploading',
        })),
      };
      return batch;
    });
    fx.operations.set('upload.status', () => batch);
    fx.operations.set('upload.renew', (_, photoId) => ({ url: `https://storage.invalid/${photoId}`, expiresAt: '2099-01-01T00:00:00Z' }));
    fx.operations.set('upload.block', (grant) => {
      if (!dropped && grant.url.endsWith('upload-2')) {
        dropped = true;
        throw new Error('The connection was interrupted.');
      }
    });
    fx.operations.set('upload.commit', () => undefined);
    fx.operations.set('upload.complete', (_, photoId) => {
      const file = batch.files.find((f) => f.photoId === photoId);
      file.state = 'Ready';
      const sample = ready.find((photo) => photo.name.startsWith(file.name.split('.')[0]));
      fx.photos['session-okafor'].push({ ...sample, id: photoId, name: file.name });
      return { state: 'Ready', failure: null };
    });
  },
  steps: [
    {
      id: 'select',
      chapter: 'Select',
      open: '/sessions/session-okafor',
      click: field('Select photos'),
      act: choose,
      after: (p) => text(/Transfer finished/)(p).waitFor(),
      show: css('.session__upload >> nth=2'),
      lens: css('.session__upload >> nth=0 >> span >> nth=1'),
      tag: 'Per file',
      title: 'Choose *the whole batch*',
      sub: 'JPEG and camera RAW together, each with its own progress.',
      kpi: ['Formats', 'JPEG + RAW'],
      card: ['Every file reports', 'Its own progress, its own result.'],
      say: 'Choose the whole batch, JPEG and RAW together. Every file reports its own progress.',
    },
    {
      id: 'rejected',
      chapter: 'Rejected',
      url: '/sessions/session-okafor',
      show: css('.session__upload:has-text("call-sheet.pdf")'),
      lens: css('.session__upload:has-text("call-sheet.pdf") small'),
      tag: 'Only this one',
      title: 'One bad file *stops nothing*',
      sub: 'A file that is not a photograph is refused by name. The rest carry on.',
      kpi: ['Refused', 'One file'],
      say: 'Someone left a call sheet in the folder. It is refused by name, and the photographs carry on.',
    },
    {
      id: 'resume',
      chapter: 'Resume',
      url: '/sessions/session-okafor',
      click: field('Select photos'),
      act: choose,
      after: async (p) => {
        await css('.session__upload:has-text("okafor-03.nef"):has-text("Ready")')(p).waitFor();
        await text(/Transfer finished/)(p).waitFor();
      },
      show: css('.session__upload >> nth=2'),
      lens: css('.session__upload:has-text("okafor-03.nef") >> span >> nth=1'),
      tag: 'Resumed',
      title: 'Dropped connection? *Pick up again*',
      sub: 'Select the same files, and only the interrupted one is sent.',
      kpi: ['Resent', 'One file'],
      card: ['Resume, not restart', 'Finished files are never sent twice.'],
      say: 'And when the connection drops, select the same files again. Only the unfinished one is sent.',
    },
    {
      id: 'previews',
      chapter: 'Previews',
      url: '/sessions/session-okafor',
      before: (p) => css('.photo-grid img')(p).waitFor(),
      show: css('.photo-grid__tile'),
      title: 'Previews *appear below*',
      sub: 'Originals are preserved. Viewable previews are made in the background.',
      kpi: ['Originals', 'Preserved'],
      card: ['Ready to review', 'Previews made in the background.'],
      say: 'The originals stay untouched, while viewable previews are prepared in the background.',
    },
  ],
  code: {
    file: 'backend/src/QuinntyneBrownStudio.Application/Photos/PhotoWorkflows.cs',
    lines: [47, 66],
    spotlight: '63-65',
    beside: 'rejected',
    title: 'Judged *one by one*',
    flow: [['Angular', 'UploadQueue'], ['API', 'Uploads'], ['Workflow', 'Create']],
    note: 'A rejected file is marked and skipped; the batch continues.',
    say: 'On the server, a rejected file is marked with a reason, and the loop simply continues.',
  },
  outro: { title: 'Off the card, *safely in.*', say: 'A full card in, and the review can begin.' },
  next: '10 · Review',
};

export const runCapture = (h) => captureJourney(h, film);
