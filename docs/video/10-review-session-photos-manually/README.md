# 10 · Review session photos manually

> **Surface:** Studio administration · **Journey:** Review session photos manually ([`docs/journeys.md`](../../journeys.md))

**Video:** [10-review-session-photos-manually.mp4](10-review-session-photos-manually.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [10-review-session-photos-manually.mp3](10-review-session-photos-manually.mp3) · **Transcript:** [script.md](script.md)

Browse the session, open any frame, recover a failed preview, and choose the keepers yourself.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Inspect | Look closely | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Retry | Recover a failed preview | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Select | Choose the keepers | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Code | Try again, safely | `backend/src/QuinntyneBrownStudio.Application/Photos/PhotoWorkflows.cs` (lines 215–230) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 10
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/10-review-session-photos-manually
node tools/video-audio/voice.mjs docs/video/10-review-session-photos-manually
node tools/video-audio/mix.mjs docs/video/10-review-session-photos-manually
node tools/video-build/build.mjs docs/video/10-review-session-photos-manually --check
node tools/video-build/build.mjs docs/video/10-review-session-photos-manually
```
