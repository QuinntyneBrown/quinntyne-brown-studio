# 15 · Browse package promotions

> **Surface:** Public site · **Journey:** Browse package promotions ([`docs/journeys.md`](../../journeys.md))

**Video:** [15-browse-package-promotions.mp4](15-browse-package-promotions.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [15-browse-package-promotions.mp3](15-browse-package-promotions.mp3) · **Transcript:** [script.md](script.md)

Published packages with a starting price, and a clear note about what a consultation may change.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Find | Find the packages | `quinntynebrown.studio/` |
| Price | See where it starts | `quinntynebrown.studio/promotions` |
| Notice | Know what may change | `quinntynebrown.studio/promotions` |
| Code | The notice is not optional | `backend/src/QuinntyneBrownStudio.Application/Presentation/Presentation.cs` (lines 36–52) |

## Where the pictures come from

The real Angular `marketing` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 15
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/15-browse-package-promotions
node tools/video-audio/voice.mjs docs/video/15-browse-package-promotions
node tools/video-audio/mix.mjs docs/video/15-browse-package-promotions
node tools/video-build/build.mjs docs/video/15-browse-package-promotions --check
node tools/video-build/build.mjs docs/video/15-browse-package-promotions
```
