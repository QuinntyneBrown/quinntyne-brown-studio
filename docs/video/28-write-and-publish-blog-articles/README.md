# 28 · Write and publish blog articles

> **Surface:** Server-rendered · **Journey:** Write and publish blog articles ([`docs/journeys.md`](../../journeys.md))

**Video:** [28-write-and-publish-blog-articles.mp4](28-write-and-publish-blog-articles.mp4) · **Stage:** [stage.html](stage.html) · **Audio:** [28-write-and-publish-blog-articles.mp3](28-write-and-publish-blog-articles.mp3) · **Transcript:** [script.md](script.md)

Draft in Markdown, add a cover image, publish on purpose, and read it back as a visitor would.

## Run sheet

| Chapter | On screen | Path |
| --- | --- | --- |
| Write | Write in Markdown | `quinntynebrown.studio/blog/admin/articles/create` |
| Cover | Add a cover image | `quinntynebrown.studio/blog/admin/articles/create` |
| Publish | Publish on purpose | `quinntynebrown.studio/blog/admin/articles` |
| Read | Read it as a visitor | `quinntynebrown.studio/blog/articles` |
| Code | No lost edits | `backend/src/QuinntyneBrownStudio.Application/Blog/Articles/Commands/PublishArticleCommandHandler.cs` (lines 14–29) |

## Where the pictures come from

The published API rendering its own Razor pages from a disposable LocalDB database, started, seeded and dropped by the capture. External services use the development adapters.

## Rebuild

`capture.config.mjs` is the source. `stage.html`, `script.md` and this file are generated from it.

```powershell
node tools/video-build/journeys.mjs 28
```

Or one stage at a time:

```powershell
node tools/video-record/capture.mjs docs/video/28-write-and-publish-blog-articles
node tools/video-audio/voice.mjs docs/video/28-write-and-publish-blog-articles
node tools/video-audio/mix.mjs docs/video/28-write-and-publish-blog-articles
node tools/video-build/build.mjs docs/video/28-write-and-publish-blog-articles --check
node tools/video-build/build.mjs docs/video/28-write-and-publish-blog-articles
```
