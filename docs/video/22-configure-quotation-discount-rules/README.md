# 22 · Configure quotation discount rules

> **Surface:** Studio administration · **Journey:** Configure quotation discount rules ([`docs/journeys.md`](../../journeys.md))

**Video:** [22-configure-quotation-discount-rules.mp4](22-configure-quotation-discount-rules.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [22-configure-quotation-discount-rules.mp3](22-configure-quotation-discount-rules.mp3) · **Transcript:** [script.md](script.md)

Reward early bookings and quiet weekdays, add seasonal codes, and let the best single offer apply.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Early | Reward booking early | `quinntynebrown.studio/admin/discounts` |
| Weekdays | Fill the quiet days | `quinntynebrown.studio/admin/discounts` |
| Codes | Add a seasonal code | `quinntynebrown.studio/admin/discounts` |
| Save | Save all three | `quinntynebrown.studio/admin/discounts` |
| Code | Tidy codes, no duplicates | `backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs` (lines 178–197) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 22
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/22-configure-quotation-discount-rules
node tools/video-audio/voice.mjs docs/video/22-configure-quotation-discount-rules
node tools/video-audio/mix.mjs docs/video/22-configure-quotation-discount-rules
node tools/video-build/build.mjs docs/video/22-configure-quotation-discount-rules --check
node tools/video-build/build.mjs docs/video/22-configure-quotation-discount-rules
```
