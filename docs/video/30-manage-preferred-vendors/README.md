# 30 · Manage preferred vendors

> **Surface:** Studio administration · **Journey:** Manage preferred vendors ([`docs/journeys.md`](../../journeys.md))

**Video:** [30-manage-preferred-vendors.mp4](30-manage-preferred-vendors.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [30-manage-preferred-vendors.mp3](30-manage-preferred-vendors.mp3) · **Transcript:** [script.md](script.md)

Makeup artists, second shooters and assistants, with contact details that are always there when you need them.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Add | Add someone you trust | `quinntynebrown.studio/admin/vendors` |
| Roles | Say what they do | `quinntynebrown.studio/admin/vendors` |
| Save | Ready when you need them | `quinntynebrown.studio/admin/vendors` |
| Code | Always reachable | `backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs` (lines 88–113) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 30
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/30-manage-preferred-vendors
node tools/video-audio/voice.mjs docs/video/30-manage-preferred-vendors
node tools/video-audio/mix.mjs docs/video/30-manage-preferred-vendors
node tools/video-build/build.mjs docs/video/30-manage-preferred-vendors --check
node tools/video-build/build.mjs docs/video/30-manage-preferred-vendors
```
