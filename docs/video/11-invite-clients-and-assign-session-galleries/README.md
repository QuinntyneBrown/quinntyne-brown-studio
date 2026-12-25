# 11 · Invite clients and assign session galleries

> **Surface:** Studio administration · **Journey:** Invite clients and assign session galleries ([`docs/journeys.md`](../../journeys.md))

**Video:** [11-invite-clients-and-assign-session-galleries.mp4](11-invite-clients-and-assign-session-galleries.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [11-invite-clients-and-assign-session-galleries.mp3](11-invite-clients-and-assign-session-galleries.mp3) · **Transcript:** [script.md](script.md)

Invite a client by email, then decide exactly which sessions they can see, and change your mind instantly.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Invite | Invite by email | `quinntynebrown.studio/admin/invitations` |
| Assign | Open one gallery | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Revoke | Take it back at once | `quinntynebrown.studio/admin/sessions/session-okafor` |
| Code | One list is the truth | `backend/src/QuinntyneBrownStudio.Application/Clients/ClientWorkflows.cs` (lines 102–114) |

## Where the pictures come from

The real Angular `admin` application (`--configuration acceptance`), driven over the acceptance suite's own `StudioFixture`. The API is not running: records and prices on screen are fixture data.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 11
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/11-invite-clients-and-assign-session-galleries
node tools/video-audio/voice.mjs docs/video/11-invite-clients-and-assign-session-galleries
node tools/video-audio/mix.mjs docs/video/11-invite-clients-and-assign-session-galleries
node tools/video-build/build.mjs docs/video/11-invite-clients-and-assign-session-galleries --check
node tools/video-build/build.mjs docs/video/11-invite-clients-and-assign-session-galleries
```
