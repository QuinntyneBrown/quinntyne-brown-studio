# 08 · Manage photography sessions

> **Surface:** Studio administration · **Journey:** Manage photography sessions ([`docs/journeys.md`](../../journeys.md))

**Video:** [08-manage-photography-sessions.mp4](08-manage-photography-sessions.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [08-manage-photography-sessions.mp3](08-manage-photography-sessions.mp3) · **Transcript:** [script.md](script.md)

Create a session, give it a time and a photographer, and let the schedule refuse a double booking.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Sessions | Start a new session | `quinntynebrown.studio/admin/sessions` |
| Plan | Set time and photographer | `quinntynebrown.studio/admin/sessions` |
| Conflict | No double booking | `quinntynebrown.studio/admin/sessions` |
| Saved | Assign another, and save | `quinntynebrown.studio/admin/sessions` |
| Code | Checked as it saves | `backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs` (lines 209–224) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 8
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/08-manage-photography-sessions
node tools/video-audio/voice.mjs docs/video/08-manage-photography-sessions
node tools/video-audio/mix.mjs docs/video/08-manage-photography-sessions
node tools/video-build/build.mjs docs/video/08-manage-photography-sessions --check
node tools/video-build/build.mjs docs/video/08-manage-photography-sessions
```
