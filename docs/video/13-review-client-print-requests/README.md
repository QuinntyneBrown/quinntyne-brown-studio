# 13 · Review client print requests

> **Surface:** Studio administration · **Journey:** Review client print requests ([`docs/journeys.md`](../../journeys.md))

**Video:** [13-review-client-print-requests.mp4](13-review-client-print-requests.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [13-review-client-print-requests.mp3](13-review-client-print-requests.mp3) · **Transcript:** [script.md](script.md)

Every client print request in one inbox, with the price and options frozen as they were on the day.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Filter | See what is waiting | `quinntynebrown.studio/admin/print-requests` |
| Open | Open the details | `quinntynebrown.studio/admin/print-requests` |
| Review | Mark it reviewed | `quinntynebrown.studio/admin/print-requests` |
| Code | Only the status changes | `backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs` (lines 266–280) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 13
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/13-review-client-print-requests
node tools/video-audio/voice.mjs docs/video/13-review-client-print-requests
node tools/video-audio/mix.mjs docs/video/13-review-client-print-requests
node tools/video-build/build.mjs docs/video/13-review-client-print-requests --check
node tools/video-build/build.mjs docs/video/13-review-client-print-requests
```
