# 29 · Manage session photo retention

> **Surface:** Studio administration · **Journey:** Manage session photo retention ([`docs/journeys.md`](../../journeys.md))

**Video:** [29-manage-session-photo-retention.mp4](29-manage-session-photo-retention.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [29-manage-session-photo-retention.mp3](29-manage-session-photo-retention.mp3) · **Transcript:** [script.md](script.md)

See when a session expires, extend it, find out what still depends on it, and delete only when it is safe.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Extend | Give it more time | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Blocked | See what depends on it | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Confirm | Confirm with full knowledge | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Queued | Then it is done | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Code | The server checks again | `backend/src/QuinntyneBrownStudio.Application/Photos/RetentionWorkflows.cs` (lines 61–78) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 29
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/29-manage-session-photo-retention
node tools/video-audio/voice.mjs docs/video/29-manage-session-photo-retention
node tools/video-audio/mix.mjs docs/video/29-manage-session-photo-retention
node tools/video-build/build.mjs docs/video/29-manage-session-photo-retention --check
node tools/video-build/build.mjs docs/video/29-manage-session-photo-retention
```
