# 18 · Read and search the studio blog

> **Surface:** Server-rendered · **Journey:** Read and search the studio blog ([`docs/journeys.md`](../../journeys.md))

**Video:** [18-read-and-search-the-studio-blog.mp4](18-read-and-search-the-studio-blog.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [18-read-and-search-the-studio-blog.mp3](18-read-and-search-the-studio-blog.mp3) · **Transcript:** [script.md](script.md)

Practical stories from the studio: easy to browse, quick to search, and pleasant to read.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Browse | Browse the stories | `quinntynebrown.studio/blog` |
| Search | Search by a word | `quinntynebrown.studio/blog/search` |
| Read | Settle in and read | `quinntynebrown.studio/blog/articles` |
| Code | Highlighted on the server | `backend/src/QuinntyneBrownStudio.Application/Blog/Articles/Queries/SearchArticlesHandler.cs` (lines 22–42) |

## Where the pictures come from

The published API rendering its own Razor pages from a disposable LocalDB database, started, seeded and dropped by the capture. External services use the development adapters.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 18
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/18-read-and-search-the-studio-blog
node tools/video-audio/voice.mjs docs/video/18-read-and-search-the-studio-blog
node tools/video-audio/mix.mjs docs/video/18-read-and-search-the-studio-blog
node tools/video-build/build.mjs docs/video/18-read-and-search-the-studio-blog --check
node tools/video-build/build.mjs docs/video/18-read-and-search-the-studio-blog
```
