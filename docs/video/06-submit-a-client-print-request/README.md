# 06 · Submit a client print request

> **Surface:** Client collection · **Journey:** Submit a client print request ([`docs/journeys.md`](../../journeys.md))

**Video:** [06-submit-a-client-print-request.mp4](06-submit-a-client-print-request.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [06-submit-a-client-print-request.mp3](06-submit-a-client-print-request.mp3) · **Transcript:** [script.md](script.md)

Choose photographs, sizes and quantities, see the exact price, and send the studio a print request.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Choose | Choose your favourites | `quinntynebrown.studio/client/prints` |
| Options | Pick size and quantity | `quinntynebrown.studio/client/prints` |
| Submit | Send it to the studio | `quinntynebrown.studio/client/prints` |
| Code | The server sets the price | `backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs` (lines 241–262) |

## Where the pictures come from

The real Angular `client` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 6
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/06-submit-a-client-print-request
node tools/video-audio/voice.mjs docs/video/06-submit-a-client-print-request
node tools/video-audio/mix.mjs docs/video/06-submit-a-client-print-request
node tools/video-build/build.mjs docs/video/06-submit-a-client-print-request --check
node tools/video-build/build.mjs docs/video/06-submit-a-client-print-request
```
