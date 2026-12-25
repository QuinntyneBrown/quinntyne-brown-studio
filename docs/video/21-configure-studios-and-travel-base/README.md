# 21 · Configure studios and travel base

> **Surface:** Studio administration · **Journey:** Configure studios and travel base ([`docs/journeys.md`](../../journeys.md))

**Video:** [21-configure-studios-and-travel-base.mp4](21-configure-studios-and-travel-base.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [21-configure-studios-and-travel-base.mp3](21-configure-studios-and-travel-base.mp3) · **Transcript:** [script.md](script.md)

Add studio spaces with real addresses and hourly fees, and choose the one base that travel is measured from.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Space | Describe the space | `quinntynebrown.studio/admin/studios` |
| Address | Confirm a real address | `quinntynebrown.studio/admin/studios` |
| Base | Make it the base | `quinntynebrown.studio/admin/studios` |
| Save | Save, and the base moves | `quinntynebrown.studio/admin/studios` |
| Code | Only ever one base | `backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs` (lines 130–144) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 21
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/21-configure-studios-and-travel-base
node tools/video-audio/voice.mjs docs/video/21-configure-studios-and-travel-base
node tools/video-audio/mix.mjs docs/video/21-configure-studios-and-travel-base
node tools/video-build/build.mjs docs/video/21-configure-studios-and-travel-base --check
node tools/video-build/build.mjs docs/video/21-configure-studios-and-travel-base
```
