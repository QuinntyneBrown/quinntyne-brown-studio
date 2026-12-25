# 03 · Send a contact inquiry

> **Surface:** Server-rendered · **Journey:** Send a contact inquiry ([`docs/journeys.md`](../../journeys.md))

**Video:** [03-send-a-contact-inquiry.mp4](03-send-a-contact-inquiry.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [03-send-a-contact-inquiry.mp3](03-send-a-contact-inquiry.mp3) · **Transcript:** [script.md](script.md)

A server-rendered contact page with real studio details, honest validation, and a reference you can keep.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Details | Know who you are writing to | `quinntynebrown.studio/contact` |
| Validation | Forget something? Nothing is lost | `quinntynebrown.studio/contact` |
| Send | Send, and keep the reference | `quinntynebrown.studio/contact` |
| Code | Saved and announced together | `backend/src/QuinntyneBrownStudio.Application/Inquiries/SubmitInquiryHandler.cs` (lines 36–58) |

## Where the pictures come from

The published API rendering its own Razor pages from a disposable LocalDB database, started, seeded and dropped by the capture. External services use the development adapters.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 3
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/03-send-a-contact-inquiry
node tools/video-audio/voice.mjs docs/video/03-send-a-contact-inquiry
node tools/video-audio/mix.mjs docs/video/03-send-a-contact-inquiry
node tools/video-build/build.mjs docs/video/03-send-a-contact-inquiry --check
node tools/video-build/build.mjs docs/video/03-send-a-contact-inquiry
```
