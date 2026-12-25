# 16 · View public print prices

> **Surface:** Public site · **Journey:** View public print prices ([`docs/journeys.md`](../../journeys.md))

**Video:** [16-view-public-print-prices.mp4](16-view-public-print-prices.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [16-view-public-print-prices.mp3](16-view-public-print-prices.mp3) · **Transcript:** [script.md](script.md)

Sizes, finishes and current prices, in the open, from the same list clients order from.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Find | Open the price list | `quinntynebrown.studio/` |
| Compare | Compare sizes and finishes | `quinntynebrown.studio/prints` |
| Recover | A hiccup? Try again | `quinntynebrown.studio/prints` |
| Code | One catalog, two audiences | `backend/src/QuinntyneBrownStudio.Application/Presentation/Presentation.cs` (lines 63–74) |

## Where the pictures come from

The real Angular `marketing` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 16
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/16-view-public-print-prices
node tools/video-audio/voice.mjs docs/video/16-view-public-print-prices
node tools/video-audio/mix.mjs docs/video/16-view-public-print-prices
node tools/video-build/build.mjs docs/video/16-view-public-print-prices --check
node tools/video-build/build.mjs docs/video/16-view-public-print-prices
```
