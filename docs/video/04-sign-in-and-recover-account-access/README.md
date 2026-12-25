# 04 · Sign in and recover account access

> **Surface:** Client collection · **Journey:** Sign in and recover account access ([`docs/journeys.md`](../../journeys.md))

**Video:** [04-sign-in-and-recover-account-access.mp4](04-sign-in-and-recover-account-access.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [04-sign-in-and-recover-account-access.mp3](04-sign-in-and-recover-account-access.mp3) · **Transcript:** [script.md](script.md)

Accept an invitation, sign in, or recover a password, without the site ever revealing who has an account.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Invitation | Accept the invitation | `quinntynebrown.studio/client/accept-invitation` |
| Sign in | Come back any time | `quinntynebrown.studio/client/login` |
| Recovery | Forgotten it? No secrets told | `quinntynebrown.studio/client/forgot-password` |
| Code | Used once, or expired | `backend/src/QuinntyneBrownStudio.Infrastructure/Identity/IdentityAccounts.cs` (lines 120–134) |

## Where the pictures come from

The real Angular `client` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 4
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/04-sign-in-and-recover-account-access
node tools/video-audio/voice.mjs docs/video/04-sign-in-and-recover-account-access
node tools/video-audio/mix.mjs docs/video/04-sign-in-and-recover-account-access
node tools/video-build/build.mjs docs/video/04-sign-in-and-recover-account-access --check
node tools/video-build/build.mjs docs/video/04-sign-in-and-recover-account-access
```
