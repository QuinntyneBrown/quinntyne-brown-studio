# 25 · Manage marketing website content

> **Surface:** Studio administration · **Journey:** Manage marketing website content ([`docs/journeys.md`](../../journeys.md))

**Video:** [25-manage-marketing-website-content.mp4](25-manage-marketing-website-content.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [25-manage-marketing-website-content.mp3](25-manage-marketing-website-content.mp3) · **Transcript:** [script.md](script.md)

Edit headings and copy for four public pages, keep drafts private, and publish in one step.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Edit | Rewrite the home page | `quinntynebrown.studio/admin/content` |
| Draft | Save it as a draft | `quinntynebrown.studio/admin/content` |
| Publish | Publish in one step | `quinntynebrown.studio/admin/content` |
| Code | Two copies, one switch | `backend/src/QuinntyneBrownStudio.Application/Presentation/Presentation.cs` (lines 21–33) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 25
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/25-manage-marketing-website-content
node tools/video-audio/voice.mjs docs/video/25-manage-marketing-website-content
node tools/video-audio/mix.mjs docs/video/25-manage-marketing-website-content
node tools/video-build/build.mjs docs/video/25-manage-marketing-website-content --check
node tools/video-build/build.mjs docs/video/25-manage-marketing-website-content
```
