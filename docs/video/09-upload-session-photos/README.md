# 09 · Upload session photos

> **Surface:** Studio administration · **Journey:** Upload session photos ([`docs/journeys.md`](../../journeys.md))

**Video:** [09-upload-session-photos.mp4](09-upload-session-photos.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [09-upload-session-photos.mp3](09-upload-session-photos.mp3) · **Transcript:** [script.md](script.md)

Hand over a whole batch of JPEG and RAW files, watch each one report back, and resume if the connection drops.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Select | Choose the whole batch | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Rejected | One bad file stops nothing | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Resume | Dropped connection? Pick up again | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Previews | Previews appear below | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Code | Judged one by one | `backend/src/QuinntyneBrownStudio.Application/Photos/PhotoWorkflows.cs` (lines 47–66) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 9
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/09-upload-session-photos
node tools/video-audio/voice.mjs docs/video/09-upload-session-photos
node tools/video-audio/mix.mjs docs/video/09-upload-session-photos
node tools/video-build/build.mjs docs/video/09-upload-session-photos --check
node tools/video-build/build.mjs docs/video/09-upload-session-photos
```
