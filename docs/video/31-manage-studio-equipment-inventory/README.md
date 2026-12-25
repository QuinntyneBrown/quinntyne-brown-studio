# 31 · Manage studio equipment inventory

> **Surface:** Studio administration · **Journey:** Manage studio equipment inventory ([`docs/journeys.md`](../../journeys.md))

**Video:** [31-manage-studio-equipment-inventory.mp4](31-manage-studio-equipment-inventory.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [31-manage-studio-equipment-inventory.mp3](31-manage-studio-equipment-inventory.mp3) · **Transcript:** [script.md](script.md)

Track equipment, quantities and reference rental rates, without ever losing a colleague’s changes.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Add | Add a piece of kit | `quinntynebrown.studio/admin/equipment` |
| Save | See it at a glance | `quinntynebrown.studio/admin/equipment` |
| Conflict | Two editors, no lost work | `quinntynebrown.studio/admin/equipment` |
| Code | One check protects everything | `backend/src/QuinntyneBrownStudio.Infrastructure/Persistence/SqlStudioTransaction.cs` (lines 27–40) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 31
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/31-manage-studio-equipment-inventory
node tools/video-audio/voice.mjs docs/video/31-manage-studio-equipment-inventory
node tools/video-audio/mix.mjs docs/video/31-manage-studio-equipment-inventory
node tools/video-build/build.mjs docs/video/31-manage-studio-equipment-inventory --check
node tools/video-build/build.mjs docs/video/31-manage-studio-equipment-inventory
```
