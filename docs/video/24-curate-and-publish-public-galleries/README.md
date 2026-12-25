# 24 · Curate and publish public galleries

> **Surface:** Studio administration · **Journey:** Curate and publish public galleries ([`docs/journeys.md`](../../journeys.md))

**Video:** [24-curate-and-publish-public-galleries.mp4](24-curate-and-publish-public-galleries.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [24-curate-and-publish-public-galleries.mp3](24-curate-and-publish-public-galleries.mp3) · **Transcript:** [script.md](script.md)

Pick finished photographs, set their order and cover, and publish a gallery when it is ready.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Name | Name the gallery | `quinntynebrown.studio/admin/public-galleries` |
| Choose | Pick your best frames | `quinntynebrown.studio/admin/public-galleries` |
| Cover | Lead with the right one | `quinntynebrown.studio/admin/public-galleries` |
| Publish | Publish when ready | `quinntynebrown.studio/admin/public-galleries` |
| Code | Only finished photographs | `backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs` (lines 239–255) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 24
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/24-curate-and-publish-public-galleries
node tools/video-audio/voice.mjs docs/video/24-curate-and-publish-public-galleries
node tools/video-audio/mix.mjs docs/video/24-curate-and-publish-public-galleries
node tools/video-build/build.mjs docs/video/24-curate-and-publish-public-galleries --check
node tools/video-build/build.mjs docs/video/24-curate-and-publish-public-galleries
```
