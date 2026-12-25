# 12 · Get Azure AI photo suggestions

> **Surface:** Studio administration · **Journey:** Get Azure AI photo suggestions ([`docs/journeys.md`](../../journeys.md))

**Video:** [12-get-azure-ai-photo-suggestions.mp4](12-get-azure-ai-photo-suggestions.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [12-get-azure-ai-photo-suggestions.mp3](12-get-azure-ai-photo-suggestions.mp3) · **Transcript:** [script.md](script.md)

Ask Azure AI about sharpness, exposure and closed eyes. It advises. It never selects or publishes.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Ask | Ask about a few frames | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Findings | Read the reasons | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Retry | A failure blocks nothing | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Code | Only ready photographs | `backend/src/QuinntyneBrownStudio.Application/Photos/AnalysisWorkflows.cs` (lines 12–32) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 12
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/12-get-azure-ai-photo-suggestions
node tools/video-audio/voice.mjs docs/video/12-get-azure-ai-photo-suggestions
node tools/video-audio/mix.mjs docs/video/12-get-azure-ai-photo-suggestions
node tools/video-build/build.mjs docs/video/12-get-azure-ai-photo-suggestions --check
node tools/video-build/build.mjs docs/video/12-get-azure-ai-photo-suggestions
```
