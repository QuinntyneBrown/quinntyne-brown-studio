# 01 · Calculate a live photography quote

> **Surface:** Public site · **Journey:** Calculate a live photography quote ([`docs/journeys.md`](../../journeys.md))

**Video:** [01-calculate-live-photography-quote.mp4](01-calculate-live-photography-quote.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [01-calculate-live-photography-quote.mp3](01-calculate-live-photography-quote.mp3) · **Transcript:** [script.md](script.md)

Describe the day and the estimate itemizes itself: hours, travel, extras, and the best discount you qualify for.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Occasion | Start with the occasion | `quinntynebrown.studio/quote` |
| Places | Add the places | `quinntynebrown.studio/quote` |
| Details | Shape the details | `quinntynebrown.studio/quote` |
| Discount | Let the best discount win | `quinntynebrown.studio/quote` |
| Code | One rule: the largest | `backend/src/QuinntyneBrownStudio.Domain/Policies/DiscountPolicy.cs` (lines 34–48) |

## Where the pictures come from

The real Angular `marketing` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 1
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/01-calculate-live-photography-quote
node tools/video-audio/voice.mjs docs/video/01-calculate-live-photography-quote
node tools/video-audio/mix.mjs docs/video/01-calculate-live-photography-quote
node tools/video-build/build.mjs docs/video/01-calculate-live-photography-quote --check
node tools/video-build/build.mjs docs/video/01-calculate-live-photography-quote
```
