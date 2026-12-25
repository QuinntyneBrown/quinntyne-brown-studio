# 05 · View assigned session galleries

> **Surface:** Client collection · **Journey:** View assigned session galleries ([`docs/journeys.md`](../../journeys.md))

**Video:** [05-view-assigned-session-galleries.mp4](05-view-assigned-session-galleries.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [05-view-assigned-session-galleries.mp3](05-view-assigned-session-galleries.mp3) · **Transcript:** [script.md](script.md)

Clients see the sessions the studio assigned to them, and nobody else’s.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Sessions | Open your session | `quinntynebrown.studio/client/galleries` |
| Photograph | Linger on one frame | `quinntynebrown.studio/client/galleries/session-okafor` |
| Private | Someone else’s stays theirs | `quinntynebrown.studio/client/galleries/session-elsewhere` |
| Code | Three questions, every time | `backend/src/QuinntyneBrownStudio.Application/Clients/PhotoAccess.cs` (lines 10–31) |

## Where the pictures come from

The real Angular `client` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 5
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/05-view-assigned-session-galleries
node tools/video-audio/voice.mjs docs/video/05-view-assigned-session-galleries
node tools/video-audio/mix.mjs docs/video/05-view-assigned-session-galleries
node tools/video-build/build.mjs docs/video/05-view-assigned-session-galleries --check
node tools/video-build/build.mjs docs/video/05-view-assigned-session-galleries
```
