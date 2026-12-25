# 17 · Read about the studio

> **Surface:** Server-rendered · **Journey:** Read about the studio ([`docs/journeys.md`](../../journeys.md))

**Video:** [17-read-about-the-studio.mp4](17-read-about-the-studio.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [17-read-about-the-studio.mp3](17-read-about-the-studio.mp3) · **Transcript:** [script.md](script.md)

The studio’s story, what it believes, who will be there on the day, and how a session unfolds.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Welcome | Meet the studio | `quinntynebrown.studio/about` |
| Story | Read how it started | `quinntynebrown.studio/about` |
| People | See who will be there | `quinntynebrown.studio/about` |
| Steps | Know what happens next | `quinntynebrown.studio/about` |
| Code | The team page writes itself | `backend/src/QuinntyneBrownStudio.Application/Presentation/GetAboutPageHandler.cs` (lines 10–22) |

## Where the pictures come from

The published API rendering its own Razor pages from a disposable LocalDB database, started, seeded and dropped by the capture. External services use the development adapters.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 17
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/17-read-about-the-studio
node tools/video-audio/voice.mjs docs/video/17-read-about-the-studio
node tools/video-audio/mix.mjs docs/video/17-read-about-the-studio
node tools/video-build/build.mjs docs/video/17-read-about-the-studio --check
node tools/video-build/build.mjs docs/video/17-read-about-the-studio
```
