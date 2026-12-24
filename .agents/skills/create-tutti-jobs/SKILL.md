---
name: create-tutti-jobs
description: Create or queue Tutti agent jobs. Use for a single job, a batch such as one job per item, parallel assignments, or a sequence of dependent tasks. Prefer a Tutti workflow for multiple jobs. Excludes employment searches and CI configuration.
---

# Create Tutti Jobs

## Choose what to create

- **One job** fits one outcome with routine steps, such as fixing a bug and testing the fix. Respect an explicit request for one job.
- **Two or more jobs** default to one named workflow, even when the user never says “workflow.” Try to create it before submitting any individual jobs. Keep independent jobs parallel. Honor requests for separate jobs, an existing workflow, or distinct workflows.
- **Plan or draft only** means stop before submission or execution. A request to create or queue jobs authorizes submitting those jobs. A request to save a workflow definition alone does not authorize running it.

## Build the workflow

1. Map each requested item or independently useful outcome to a short, unique step ID and a descriptive title. Check the count against the request. Avoid adding a coordinator job or a final report unless the outcome requires it.
2. Give each worker a self-contained prompt with its objective, accessible inputs, scope, relevant constraints, expected deliverable and completion check. Preserve the requested repository, ref and execution settings. Keep secrets out of job text.
3. Add a dependency only when a job needs a predecessor to succeed. Name exactly which results it consumes and how they arrive. Jobs can have separate workspaces. For code or files, use a supported artifact handoff or an accessible revision. Ordering alone does not transfer edits.
4. Check for missing inputs, cycles and overlapping writes. For example, two reviews can run together, then a requested summary waits for both. If either review fails, hold the summary.

## Create and verify

Check the available Tutti tools for workflow creation, including the app when accessible and authorized. Check `tutti --help` if the CLI is installed. A missing CLI command alone does not rule out a native workflow.

- **Native workflow available** — Create one workflow with the steps, dependency edges and input mappings above. Verify its saved steps and dependencies. For a job submission request, start it once if saving it did not already start it. Do not also submit its steps separately.
- **Standalone job** — Use the job creation tool or pipe the prompt to `tutti submit - --title "Review checkout" --kind review --key <unique-request-key>`. Replace the example values. Use the same key for retries of that submission. Save the returned ID.
- **No native workflow support** — Use the local workflow below if the CLI supports `submit`, `--key` and `wait`. With only individual job tools, follow the same plan manually, submitting ready jobs together and checking predecessor success before releasing dependents. If native creation is required, a handoff cannot be represented, or submission is unavailable, provide the plan and identify the missing capability.

After an ambiguous submission, reconcile with Tutti before switching methods or retrying. Report the workflow name and native ID or local plan path, job titles and returned IDs, dependencies, and any blocked or pending steps. Distinguish saved, submitted and completed work. Use `tutti jobs` or `tutti wait <job-id>` when status or results are requested.

## Local workflow fallback

Save a JSON plan in the working directory. This example uses the bundled helper's format.

```json
{
  "name": "Release review",
  "jobs": [
    {"id": "api", "title": "Review API changes", "kind": "review", "prompt": "The orders API replaced customerId with buyerId. Describe the impact on existing clients and the required change in two sentences."},
    {"id": "ui", "title": "Review UI changes", "kind": "review", "prompt": "Export moved from Settings to the Orders menu. Write one sentence explaining the new steps to users."},
    {"id": "brief", "title": "Write release brief", "inputs": ["api", "ui"], "prompt": "Combine both reviews into a release brief of at most 100 words with separate sections for developers and users."}
  ]
}
```

- Use `needs` for success prerequisites without sharing data. Use `inputs` for prerequisites whose **full text output** may be shared with this worker. Both create dependencies. Only forward suitable, bounded results. Missing text blocks consumers. The helper does not copy files.
- Optional job fields include `kind` (defaults to `custom`) and `repo` (repository URL, optionally with `@ref`). Use a supported native interface for settings the helper cannot preserve.
- Resolve [scripts/workflow.py](scripts/workflow.py) relative to this skill. Preview with Python 3.9+ using `python <skill-dir>/scripts/workflow.py plan.json`. Check the displayed jobs and edges. Preview makes no Tutti calls.
- To run, repeat with `--submit` using the configured Tutti CLI. Keep the helper running until it has submitted all eligible steps. It waits only for prerequisites. The local plan has no native workflow ID.
- Keep the private `plan.json.run.json` receipt beside the plan. After interruption, rerun the unchanged plan with `--submit` to reuse saved IDs and submission keys. Stopping the helper leaves submitted jobs running. Use a fresh plan path for an intentionally new run.
