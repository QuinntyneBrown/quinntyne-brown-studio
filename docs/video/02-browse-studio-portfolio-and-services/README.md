# 02 · Browse studio portfolio and services

> **Surface:** Public site · **Journey:** Browse studio portfolio and services ([`docs/journeys.md`](../../journeys.md))

**Video:** [02-browse-studio-portfolio-and-services.mp4](02-browse-studio-portfolio-and-services.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [02-browse-studio-portfolio-and-services.mp3](02-browse-studio-portfolio-and-services.mp3) · **Transcript:** [script.md](script.md)

A quiet home page, published galleries, and one clear path from admiring a photograph to planning your own.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Home | Arrive to selected work | `quinntynebrown.studio/` |
| Portfolio | Open a gallery | `quinntynebrown.studio/portfolio` |
| Photograph | See it full size | `quinntynebrown.studio/galleries/family-portraits-autumn-light` |
| Services | Find your occasion | `quinntynebrown.studio/services` |
| Code | Drafts stay private | `backend/src/QuinntyneBrownStudio.Application/Presentation/Presentation.cs` (lines 75–85) |

## Where the pictures come from

The real Angular `marketing` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 2
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/02-browse-studio-portfolio-and-services
node tools/video-audio/voice.mjs docs/video/02-browse-studio-portfolio-and-services
node tools/video-audio/mix.mjs docs/video/02-browse-studio-portfolio-and-services
node tools/video-build/build.mjs docs/video/02-browse-studio-portfolio-and-services --check
node tools/video-build/build.mjs docs/video/02-browse-studio-portfolio-and-services
```
