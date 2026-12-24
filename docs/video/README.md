# Quinntyne Brown Studio — Broadcast Narrated Video Infrastructure

Reusable, deterministic 1080p @ 30fps narrated video pipeline for **Quinntyne Brown Studio**, engineered to run reliably on Windows (PowerShell), macOS, and Linux directly from this repository checkout.

## Aesthetic & Architecture

Every film combines four deterministic layers into a single broadcast-grade `1920x1080` MP4 (`<= 15 MiB` budget so every video fits under Tutti's 16 MiB artifact cap):

1. **WebGPU 3D Visual Stage ([`assets/stage-runtime.js`](assets/stage-runtime.js) + [`assets/stage.css`](assets/stage.css)):**
   - Vendored **Three.js WebGPU** (`assets/vendor/three.webgpu.min.js` + `three.core.min.js`, MIT) initializing `THREE.WebGPURenderer` with automatic WebGL2 and high-DPI Canvas2D optical fallback.
   - Brand-grounded palette from [`docs/design-system/tokens/tokens.css`](../design-system/tokens/tokens.css): deep obsidian (`#171b17`), warm charcoal ink (`#242620`), archival gallery paper (`#f5f5f0`), editorial sage-olive (`#8f9a7c` / `#5b654c`), and golden-hour optical rim light (`#dcb96c`).
   - Bundled offline **OFL 1.1 fonts** (`assets/fonts/`): **Cormorant Garamond** (display serif), **Plus Jakarta Sans** (editorial sans), and **JetBrains Mono** (real-code panels).
   - Pure deterministic film-time engine `await window.render(t)`: 9-blade animated camera-aperture iris, golden-hour bokeh particles, beat-synced directional swipes, mechanical twin-curtain shutter wipes, iris reveals, spring-eased kinetic titles, animated cursor paths with tactile click ripples, optical magnifying lens loupes, and split-screen live-app + syntax-highlighted real-code panels with line spotlights and architectural data-flow bridges.
2. **Hugging Face Kokoro-82M Narration ([`tools/video-audio/voice.mjs`](../../tools/video-audio/voice.mjs)):**
   - Synthesizes per-paragraph narration using the free Hugging Face Kokoro-82M Gradio API (`https://nymbo-kokoro-tts.hf.space/gradio_api/call/generate_speech`, voice `af_heart`, speed `0.98`, optional `HF_TOKEN` header).
   - Pronunciation lexicon in [`assets/pronunciations.json`](assets/pronunciations.json) (`Quinntyne`, `MediatR`, `Angular`, `EF Core`, `LocalDB`, `Entra`, `CAD`, `RAW`, `Azure AI`, `API`, `URL`, `HTTP`, and more).
   - SHA-256 content cache under `docs/video/.cache/voice/` (gitignored), exponential backoff retries, and resilient fallback chain (secondary HF Kokoro Space -> local `kokoro-onnx` -> `edge-tts`).
3. **Musical Bar-Grid Mixer & Sound Design ([`tools/video-audio/mix.mjs`](../../tools/video-audio/mix.mjs)):**
   - Powered by [`assets/music/port-of-spain-soca.mp3`](assets/music/port-of-spain-soca.mp3) (120 BPM Trinidad steelpan & brass carnival groove, CC-BY 4.0 — see [`assets/music/CREDITS.md`](assets/music/CREDITS.md) and [`assets/music/port-of-spain-soca.json`](assets/music/port-of-spain-soca.json)).
   - Aligns scene boundaries to the 120 BPM bar grid, smoothly ducks music (`-16 dB` under speech, `-5 dB` between lines & 3.0 s musical outro), layers synthesized camera-shutter / directional-swipe / iris / UI-click SFX, masters stereo audio to **`-16 LUFS`** (two-pass EBU R128, `-1.5 dBTP` ceiling, zero clipping), and generates `<filmDir>/timing.js`.
4. **Live Angular Click-Through & Real-Code Capture ([`tools/video-record/capture.mjs`](../../tools/video-record/capture.mjs)) + 1080p Builder ([`tools/video-build/build.mjs`](../../tools/video-build/build.mjs)):**
   - Builds/serves the real Angular `marketing`, `admin`, and `client` apps using `--configuration acceptance` with controlled Playwright fixtures mirroring `e2e/page-objects/studio-fixture.ts` and `e2e/demo/photographs.ts` (no SQL Server LocalDB required).
   - Captures crisp 1920x1080 screenshots + exact element percentage coordinates (`shots/capture-manifest.json`) and extracts syntax-highlighted verbatim code lines directly from `backend/src/` and `frontend/projects/`.
   - Renders deterministic 1920x1080 @ 30fps H.264/AAC MP4s via headless Chromium + `ffmpeg`, automatically enforcing the `<= 15 MiB` cap, plus a `--check` QA mode that renders key frames to PNG for visual inspection.

---

## Prerequisites

- **Node.js 24+** (`node -v`)
- **ffmpeg & ffprobe** on `PATH` (or override via `FFMPEG_PATH` / `FFPROBE_PATH`)
- **Chromium** (Playwright Chromium in `e2e/node_modules`, or system Chrome/Edge — override via `CHROME_PATH` / `EDGE_PATH`)
- **One-time frontend + e2e install** (only needed for capturing fresh live Angular screenshots):

```powershell
# Windows (PowerShell) — run from repository root
npm ci --prefix frontend
npm ci --prefix e2e
```

```bash
# macOS / Linux — run from repository root
npm ci --prefix frontend
npm ci --prefix e2e
```

Optional environment variables:
- `HF_TOKEN` — optional Hugging Face access token (increases Space quota; not required for `nymbo-kokoro-tts.hf.space`).
- `QBS_TTS_VOICE` — Kokoro voice override (default: `af_heart`).
- `QBS_TTS_SPEED` — speaking pace override (default: `0.98`).
- `FFMPEG_PATH` / `FFPROBE_PATH` / `CHROME_PATH` — custom binary paths if not on `PATH`.

---

## End-to-End Authoring & Render Workflow

Every journey film lives in its own numbered folder `docs/video/NN-slug/`:

```text
docs/video/NN-slug/
  README.md            Outline, run sheet, verified paths, and commands
  script.md            Narration script (# Title, ## Chapter {#id}, paragraphs)
  capture.config.mjs   Playwright live Angular click-through + real code extraction
  stage.html           Declarative choreographed stage using ../assets/stage.css & stage-runtime.js
  shots/               1920x1080 live Angular PNG screenshots + capture-manifest.json
  timing.js            Generated by mix.mjs (BPM bar grid, scene windows, captions)
  NN-slug.mp3          Generated mastered narration + Soca mix (-16 LUFS)
  NN-slug.mp4          Generated 1920x1080 @ 30fps H.264/AAC broadcast video (<= 15 MiB)
```

### Render Any Film (Windows PowerShell & Cross-Platform)

```powershell
# 1. Capture real Angular live-site screenshots & verify code snippets
node tools/video-record/capture.mjs docs/video/00-studio-showcase

# 2. Validate script offline (word count, pronunciations, estimated length)
node tools/video-audio/voice.mjs docs/video/00-studio-showcase --dry-run

# 3. Synthesize narration takes via Hugging Face Kokoro-82M (cached by SHA-256)
node tools/video-audio/voice.mjs docs/video/00-studio-showcase

# 4. Align scenes to 120 BPM Soca bar grid, add SFX, duck & master to -16 LUFS
node tools/video-audio/mix.mjs docs/video/00-studio-showcase

# 5. QA key frames (renders PNGs to docs/video/.cache/<slug>/qa-frames/ for visual review)
node tools/video-build/build.mjs docs/video/00-studio-showcase --check

# 6. Render deterministic 1920x1080 @ 30fps MP4 (auto-enforces <= 15 MiB budget)
node tools/video-build/build.mjs docs/video/00-studio-showcase
```

### Verify Output Media & Size Budget (`<= 15 MiB`)

```powershell
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels -of default=noprint_wrappers=1 docs/video/00-studio-showcase/00-studio-showcase.mp4
```

### Pronunciation Check Helper

```powershell
node tools/video-audio/voice.mjs --say "Quinntyne Brown Studio runs Angular, MediatR, and EF Core on LocalDB." --out docs/video/.cache/pronunciation-test.wav
```

### Size Budget Rules (`<= 15 MiB`)

- `tools/video-build/build.mjs` starts at `CRF 20` (`libx264`, `yuv420p`, `maxrate 4.2M`) with `160 kbps` AAC stereo audio.
- If a longer journey video (e.g., 60–90 s) exceeds `15 MiB`, `build.mjs` automatically re-encodes at a calibrated bitrate targeting `14.2 MiB` so every artifact stays safely under Tutti's `16 MiB` file limit.
- Never commit `docs/video/.cache/` (already gitignored).

---

## Film & 31-Journey Index

Derived verbatim from [`docs/journeys.md`](../journeys.md). Film `00` is the verified end-to-end infrastructure smoke showcase; films `01`–`31` correspond 1-to-1 with every studio user journey.

| # | Folder | Journey / Film Title | App Surface | Status |
| :---: | --- | --- | --- | --- |
| 00 | [`00-studio-showcase/`](00-studio-showcase/README.md) | **Studio Showcase (Infrastructure Smoke Film)** | Marketing · Admin · Client · Clean Architecture | Ready (`00-studio-showcase.mp4`) |
| 01 | `01-calculate-live-photography-quote/` | Calculate a live photography quote | Marketing (`/quote`) | Planned |
| 02 | `02-browse-studio-portfolio-and-services/` | Browse studio portfolio and services | Marketing (`/`, `/portfolio`, `/services`) | Planned |
| 03 | `03-send-a-contact-inquiry/` | Send a contact inquiry | Marketing (`/contact`) | Planned |
| 04 | `04-sign-in-and-recover-account-access/` | Sign in and recover account access | Admin & Client (`/login`, `/accept-invitation`) | Planned |
| 05 | `05-view-assigned-session-galleries/` | View assigned session galleries | Client (`/galleries`) | Planned |
| 06 | `06-submit-a-client-print-request/` | Submit a client print request | Client (`/prints`) | Planned |
| 07 | `07-create-and-edit-client-albums/` | Create and edit client albums | Client (`/albums`) | Planned |
| 08 | `08-manage-photography-sessions/` | Manage photography sessions | Admin (`/sessions`) | Planned |
| 09 | `09-upload-session-photos/` | Upload session photos | Admin (`/sessions/:id`) | Planned |
| 10 | `10-review-session-photos-manually/` | Review session photos manually | Admin (`/sessions/:id`) | Planned |
| 11 | `11-invite-clients-and-assign-session-galleries/` | Invite clients and assign session galleries | Admin (`/invitations`, `/sessions/:id`) | Planned |
| 12 | `12-get-azure-ai-photo-suggestions/` | Get Azure AI photo suggestions | Admin (`/sessions/:id`) | Planned |
| 13 | `13-review-client-print-requests/` | Review client print requests | Admin (`/print-requests`) | Planned |
| 14 | `14-review-contact-inquiries/` | Review contact inquiries | Admin (`/inquiries`) | Planned |
| 15 | `15-browse-package-promotions/` | Browse package promotions | Marketing (`/promotions`) | Planned |
| 16 | `16-view-public-print-prices/` | View public print prices | Marketing (`/prints`) | Planned |
| 17 | `17-read-about-the-studio/` | Read about the studio | Marketing (`/about`) | Planned |
| 18 | `18-read-and-search-the-studio-blog/` | Read and search the studio blog | Marketing (`/blog`) | Planned |
| 19 | `19-configure-quotation-rates/` | Configure quotation rates | Admin (`/rates`) | Planned |
| 20 | `20-manage-photographers-and-schedules/` | Manage photographers and schedules | Admin (`/photographers`, `/schedule/:id`) | Planned |
| 21 | `21-configure-studios-and-travel-base/` | Configure studios and travel base | Admin (`/studios`) | Planned |
| 22 | `22-configure-quotation-discount-rules/` | Configure quotation discount rules | Admin (`/discounts`) | Planned |
| 23 | `23-configure-print-options-and-prices/` | Configure print options and prices | Admin (`/print-options`) | Planned |
| 24 | `24-curate-and-publish-public-galleries/` | Curate and publish public galleries | Admin (`/public-galleries`) | Planned |
| 25 | `25-manage-marketing-website-content/` | Manage marketing website content | Admin (`/content`) | Planned |
| 26 | `26-publish-package-promotions/` | Publish package promotions | Admin (`/promotions`) | Planned |
| 27 | `27-configure-studio-contact-details/` | Configure studio contact details | Admin (`/studio-details`) | Planned |
| 28 | `28-write-and-publish-blog-articles/` | Write and publish blog articles | Admin (`/blog`) | Planned |
| 29 | `29-manage-session-photo-retention/` | Manage session photo retention | Admin (`/sessions/:id`) | Planned |
| 30 | `30-manage-preferred-vendors/` | Manage preferred vendors | Admin (`/vendors`) | Planned |
| 31 | `31-manage-studio-equipment-inventory/` | Manage studio equipment inventory | Admin (`/equipment`) | Planned |
