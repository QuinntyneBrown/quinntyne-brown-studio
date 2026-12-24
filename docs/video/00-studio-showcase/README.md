# 00 · Quinntyne Brown Studio Showcase

> **Runtime:** ~26 s · **Audience:** Prospective clients, engineers & reviewers · **Role:** End-to-end smoke film proving the narrated video infrastructure

**Video:** [00-studio-showcase.mp4](00-studio-showcase.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [00-studio-showcase.mp3](00-studio-showcase.mp3) · **Transcript:** [script.md](script.md)

## Why this video exists

Proves every layer of the Quinntyne Brown Studio narrated video pipeline end-to-end: Hugging Face Kokoro-82M narration (`af_heart`), 120 BPM Trinidad steelpan & brass Soca bar-grid audio mix mastered to `-16 LUFS`, vendored Three.js WebGPU 3D camera-aperture & bokeh stage, real captured Angular `marketing` / `admin` / `client` screenshots, optical magnifying lens zoom, and verbatim syntax-highlighted Clean Architecture C# code.

## Code & live assets on screen

| Asset | Source |
| --- | --- |
| Marketing home & published gallery | Live Angular `marketing` (`--configuration acceptance`) |
| Live wedding quote calculator | Live Angular `marketing` `/quote` with `AUTUMN26` discount |
| Discount policy C# source | `backend/src/QuinntyneBrownStudio.Domain/Policies/DiscountPolicy.cs` (lines 18–47) |
| Admin sessions workspace | Live Angular `admin` `/sessions` |
| Client gallery viewer | Live Angular `client` `/galleries/session-okafor` |

## Rebuild commands

```powershell
node tools/video-record/capture.mjs docs/video/00-studio-showcase
node tools/video-audio/voice.mjs docs/video/00-studio-showcase
node tools/video-audio/mix.mjs docs/video/00-studio-showcase
node tools/video-build/build.mjs docs/video/00-studio-showcase --check
node tools/video-build/build.mjs docs/video/00-studio-showcase
```
