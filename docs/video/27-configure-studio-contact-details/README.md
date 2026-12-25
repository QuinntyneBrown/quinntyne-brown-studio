# 27 · Configure studio contact details

> **Surface:** Studio administration · **Journey:** Configure studio contact details ([`docs/journeys.md`](../../journeys.md))

**Video:** [27-configure-studio-contact-details.mp4](27-configure-studio-contact-details.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [27-configure-studio-contact-details.mp3](27-configure-studio-contact-details.mp3) · **Transcript:** [script.md](script.md)

One place for the studio’s email, phone, hours and reply time, shown on the contact page.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Reach | Email and phone | `quinntynebrown.studio/admin/studio-details` |
| Hours | Hours, and a promise | `quinntynebrown.studio/admin/studio-details` |
| Save | Save, and it shows | `quinntynebrown.studio/admin/studio-details` |
| Code | Optional, but never wrong | `backend/src/QuinntyneBrownStudio.Application/Catalog/AdminCatalog.cs` (lines 156–168) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 27
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/27-configure-studio-contact-details
node tools/video-audio/voice.mjs docs/video/27-configure-studio-contact-details
node tools/video-audio/mix.mjs docs/video/27-configure-studio-contact-details
node tools/video-build/build.mjs docs/video/27-configure-studio-contact-details --check
node tools/video-build/build.mjs docs/video/27-configure-studio-contact-details
```
