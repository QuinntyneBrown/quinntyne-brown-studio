# Issues

This repository tracks work as numbered Markdown files in `docs/issues/`, created from [`TEMPLATE.md`](TEMPLATE.md). GitHub Issues are not used.

## Browsing issues

Run the local Issues Viewer from the repository root:

```bash
npm run issues
```

Then open `http://127.0.0.1:4321` in a browser (set `PORT` to override the port, e.g. `PORT=5000 npm run issues`).

You can also open `tools/issues-viewer/index.html` directly from disk and choose the repository folder.

## Issue file conventions

The Issues Viewer parses files in `docs/issues/` using these conventions:

- **File name:** `NNN-short-slug.md`, zero-padded and numbered sequentially from `001` without gaps. Never reuse a number. `TEMPLATE.md` is excluded from the list, and `README.md` is rendered as the overview.
- **Title:** First `# ` heading, formatted as `# NNN — Title`.
- **Meta line:** First line containing `**Status:**`, with fields separated by `·`:
  ```markdown
  **Status:** Open · **Type:** Slice · **Journey:** J01 · **Effort:** 2 days
  ```
  - **Status:** `Open` or `Completed` (`Done` and `Closed` also count as complete).
  - **Type:** `Slice` or `Epic` (epics are excluded from slice metrics).
  - **Journey:** A journey code from `docs/journeys.md`, or `n/a`.
  - **Effort:** A number of days (e.g. `0.5 days`, `1 day`, `2 days`).
- **Checklists:** `- [ ]` and `- [x]` items are counted per issue to display completion progress.
- **Linked documents:** Relative links to `.md` files under `docs/` open in place inside the viewer.

## Issues

No issues have been filed yet. Create the first issue as `001-<short-slug>.md` from [`TEMPLATE.md`](TEMPLATE.md).
