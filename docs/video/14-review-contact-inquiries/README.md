# 14 · Review contact inquiries

> **Surface:** Studio administration · **Journey:** Review contact inquiries ([`docs/journeys.md`](../../journeys.md))

**Video:** [14-review-contact-inquiries.mp4](14-review-contact-inquiries.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [14-review-contact-inquiries.mp3](14-review-contact-inquiries.mp3) · **Transcript:** [script.md](script.md)

Messages from the contact page land in one inbox, newest first, ready for a personal reply.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Inbox | Newest at the top | `quinntynebrown.studio/admin/inquiries` |
| Read | Read it as written | `quinntynebrown.studio/admin/inquiries` |
| Review | Reply, then mark it done | `quinntynebrown.studio/admin/inquiries` |
| Code | The message never changes | `backend/src/QuinntyneBrownStudio.Application/Inquiries/ReviewInquiryHandler.cs` (lines 11–25) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 14
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/14-review-contact-inquiries
node tools/video-audio/voice.mjs docs/video/14-review-contact-inquiries
node tools/video-audio/mix.mjs docs/video/14-review-contact-inquiries
node tools/video-build/build.mjs docs/video/14-review-contact-inquiries --check
node tools/video-build/build.mjs docs/video/14-review-contact-inquiries
```
