# 26 · Publish package promotions

> **Surface:** Studio administration · **Journey:** Publish package promotions ([`docs/journeys.md`](../../journeys.md))

**Video:** [26-publish-package-promotions.mp4](26-publish-package-promotions.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [26-publish-package-promotions.mp3](26-publish-package-promotions.mp3) · **Transcript:** [script.md](script.md)

Write a package, set an indicative price, publish it, and take it down when the season ends.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Write | Write the offer | `quinntynebrown.studio/admin/promotions` |
| Publish | Publish with one tick | `quinntynebrown.studio/admin/promotions` |
| Withdraw | Retire last season’s | `quinntynebrown.studio/admin/promotions` |
| Code | Three simple checks | `backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs` (lines 114–125) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 26
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/26-publish-package-promotions
node tools/video-audio/voice.mjs docs/video/26-publish-package-promotions
node tools/video-audio/mix.mjs docs/video/26-publish-package-promotions
node tools/video-build/build.mjs docs/video/26-publish-package-promotions --check
node tools/video-build/build.mjs docs/video/26-publish-package-promotions
```
