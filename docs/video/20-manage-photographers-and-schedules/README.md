# 20 · Manage photographers and schedules

> **Surface:** Studio administration · **Journey:** Manage photographers and schedules ([`docs/journeys.md`](../../journeys.md))

**Video:** [20-manage-photographers-and-schedules.mp4](20-manage-photographers-and-schedules.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [20-manage-photographers-and-schedules.mp3](20-manage-photographers-and-schedules.mp3) · **Transcript:** [script.md](script.md)

Keep the team list current, then set working hours, time off and travel buffers that quotes respect.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Team | Choose a photographer | `quinntynebrown.studio/admin/photographers` |
| Working | Add working hours | `quinntynebrown.studio/admin/schedule/photographer-2` |
| Buffers | Block time, add breathing room | `quinntynebrown.studio/admin/schedule/photographer-2` |
| Save | Save, and quotes know | `quinntynebrown.studio/admin/schedule/photographer-2` |
| Code | Does it really fit? | `backend/src/QuinntyneBrownStudio.Application/Scheduling/Scheduling.cs` (lines 94–113) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 20
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/20-manage-photographers-and-schedules
node tools/video-audio/voice.mjs docs/video/20-manage-photographers-and-schedules
node tools/video-audio/mix.mjs docs/video/20-manage-photographers-and-schedules
node tools/video-build/build.mjs docs/video/20-manage-photographers-and-schedules --check
node tools/video-build/build.mjs docs/video/20-manage-photographers-and-schedules
```
