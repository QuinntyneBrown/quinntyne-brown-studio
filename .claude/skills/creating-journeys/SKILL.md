---
name: creating-journeys
description: Create and maintain docs/journeys.md, deriving app journeys from specs, detailed designs and mocks and ranking them by product value with remaining effort and completion. Use for journey inventories, prioritization, progress estimates and the review after every repository change.
---

# Maintain app journeys

Create or refresh `docs/journeys.md` before finishing each change. Review the diff against the existing table and include any updates in the same change. Leave the file untouched when it is already accurate.

## Discover journeys

On creation and every refresh, check all three sources below, including files linked from their indexes. Look for equivalent locations if the project uses a different layout. Use the brief and relevant issues for context and priorities.

1. **Specs** (`docs/specs/`). Extract user goals and acceptance criteria, including alternate outcomes, recovery and accessibility needs.
2. **Detailed designs** (`docs/detailed-designs/`). Follow each feature's entry points, decisions, dependencies, state transitions and failure paths to the outcome the user can achieve.
3. **Mocks** (`docs/mocks/`). Use the manifest or gallery to locate screens, then inspect the actual pages, dialogs and notifications. Follow actions through success, cancellation, errors and retries. Ignore mock navigation and demo controls.

Cross-check by requirement ID where available, otherwise by user intent. Map each distinct goal to a row and check every existing row against the sources. Include planned, partial and completed journeys even if only one source describes them. Merge screen variants that serve the same goal. Exclude the issue viewer, developer tooling and internal tasks.

Use current explicit requirements to resolve conflicting behavior. If a source is absent or a conflict remains, use the available evidence, preserve supported rows and flag material gaps in the handoff. Keep the source mapping out of the table. Verify progress separately against the app implementation and test results.

## Write the table

Write exactly one Markdown table. Start on the first line with these two lines and append one row per journey. Omit titles, overviews, notes, totals and all other content. If the app has no defined journeys yet, keep just the header and separator.

```markdown
| Name | Description | Effort (days) | Completion % |
| --- | --- | ---: | ---: |
```

- Rank by descending product value. Follow explicit priorities, then weigh how central the outcome is to the product, how many users need it and the cost of failure. Keep ties stable.
- Use a short verb phrase for the name and one concrete sentence describing the user's action and outcome. Escape literal pipes.
- Estimate remaining working days for one intermediate developer, including integration, testing and verification. Use a nonnegative number, allowing fractions. Use zero only for completed journeys.
- Estimate completion from the share of required behavior demonstrably working, weighted by significance. Use whole percentages from 0% for no demonstrated behavior to 100% for a verified end-to-end outcome. Plans, mockups and closed tickets alone earn no credit.

Reconcile additions, changed scope, regressions and removals. Preserve supported estimates for unaffected rows. Check coverage, unique names, ranking, four cells per row and consistency between remaining effort and completion.
