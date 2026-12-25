# 07 · Create and edit client albums

> **Surface:** Client collection · **Journey:** Create and edit client albums ([`docs/journeys.md`](../../journeys.md))

**Video:** [07-create-and-edit-client-albums.mp4](07-create-and-edit-client-albums.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [07-create-and-edit-client-albums.mp3](07-create-and-edit-client-albums.mp3) · **Transcript:** [script.md](script.md)

Clients gather photographs into named albums, arrange them, and come back to change their minds.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Create | Give it a name | `quinntynebrown.studio/client/albums` |
| Select | Gather the ones you love | `quinntynebrown.studio/client/albums` |
| Arrange | Put them in order | `quinntynebrown.studio/client/albums` |
| Save | Save, and return any time | `quinntynebrown.studio/client/albums` |
| Code | Lost access, kept place | `backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs` (lines 168–195) |

## Where the pictures come from

The real Angular `client` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 7
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/07-create-and-edit-client-albums
node tools/video-audio/voice.mjs docs/video/07-create-and-edit-client-albums
node tools/video-audio/mix.mjs docs/video/07-create-and-edit-client-albums
node tools/video-build/build.mjs docs/video/07-create-and-edit-client-albums --check
node tools/video-build/build.mjs docs/video/07-create-and-edit-client-albums
```
