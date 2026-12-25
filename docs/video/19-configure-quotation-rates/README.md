# 19 · Configure quotation rates

> **Surface:** Studio administration · **Journey:** Configure quotation rates ([`docs/journeys.md`](../../journeys.md))

**Video:** [19-configure-quotation-rates.mp4](19-configure-quotation-rates.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [19-configure-quotation-rates.mp3](19-configure-quotation-rates.mp3) · **Transcript:** [script.md](script.md)

Hourly rates for four services, plus travel, equipment, lunch and assistants, feeding every new quote.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Services | Price each service | `quinntynebrown.studio/admin/rates` |
| Expenses | Cover the real costs | `quinntynebrown.studio/admin/rates` |
| Save | Save, and it is live | `quinntynebrown.studio/admin/rates` |
| Code | It refuses to guess | `backend/src/QuinntyneBrownStudio.Application/Quotations/CalculateQuoteHandler.cs` (lines 25–38) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 19
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/19-configure-quotation-rates
node tools/video-audio/voice.mjs docs/video/19-configure-quotation-rates
node tools/video-audio/mix.mjs docs/video/19-configure-quotation-rates
node tools/video-build/build.mjs docs/video/19-configure-quotation-rates --check
node tools/video-build/build.mjs docs/video/19-configure-quotation-rates
```
