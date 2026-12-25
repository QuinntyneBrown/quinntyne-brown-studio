# 23 · Configure print options and prices

> **Surface:** Studio administration · **Journey:** Configure print options and prices ([`docs/journeys.md`](../../journeys.md))

**Video:** [23-configure-print-options-and-prices.mp4](23-configure-print-options-and-prices.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [23-configure-print-options-and-prices.mp3](23-configure-print-options-and-prices.mp3) · **Transcript:** [script.md](script.md)

Sizes, finishes and prices in a single catalog that feeds the public price list and client orders.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Add | Add a new size | `quinntynebrown.studio/admin/print-options` |
| Publish | Save, and it is on sale | `quinntynebrown.studio/admin/print-options` |
| Reprice | Change a price | `quinntynebrown.studio/admin/print-options` |
| Code | No stale price tags | `backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs` (lines 32–46) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 23
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/23-configure-print-options-and-prices
node tools/video-audio/voice.mjs docs/video/23-configure-print-options-and-prices
node tools/video-audio/mix.mjs docs/video/23-configure-print-options-and-prices
node tools/video-build/build.mjs docs/video/23-configure-print-options-and-prices --check
node tools/video-build/build.mjs docs/video/23-configure-print-options-and-prices
```
