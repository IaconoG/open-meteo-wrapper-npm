---
name: agent-handoff
description: "Writes or consumes the compact per-stage handoff in .opencode/plans/HANDOFF.md, keeping only facts the next agent cannot derive from the repo, AGENTS.md, or the repo skills."
---

# Agent Handoff

Use when closing a stage of a multi-stage plan or when starting from a handoff.

## Location and lifecycle

- One active handoff at a time: `.opencode/plans/HANDOFF.md` (git-tracked; not published because `package.json.files` excludes `.opencode`).
- The agent closing a stage writes the next handoff, or deletes the file when no stage follows.
- The agent consuming a stage deletes the file in its branch before the merge; git history keeps the record.
- Do not keep stale handoffs on `main`.

## What belongs in a handoff

Only facts the next agent cannot derive cheaply:

1. Goal and confirmed target version.
2. Base branch/commit and merge target, with confirmation rules.
3. Scope and definition of done.
4. Concrete cases that exist only in the plan (fixture zones, edge cases, limits).
5. Known traps: stale docs, contradictory instructions, files that must not be touched.
6. Stop condition and deliverables (what to report, whether a release is expected).

## What stays out

- Repo state: branch, HEAD, commits, version, file tree (one or two git commands).
- Rules already in `AGENTS.md` or the repo skills (`release`, `docs-sync`, `deps-upgrade`, ...).
- History of decisions already executed; implementation narratives and old validation results.
- Full release notes or changelog drafts; generate them from the final `CHANGELOG.md`.
- Chat-only IDs (`P2-x`, "section 5") without a one-line definition.

## Template

```md
# Handoff <stage> — <goal>

<Confirmed target version>. Base: <branch/commit>. Merge to <target> only with explicit confirmation.

## Scope

1. ...
2. ...

## Stop and deliver

- No commit/tag/push/publish/merge without explicit confirmation.
- Deliver: summary, validation results, proposed commits, release notes (if any).
- Delete this file in your branch before the merge.
- Out of scope: ...
```

## Checklist

- [ ] Every line is non-derivable or a decision, not repo state.
- [ ] No duplication of `AGENTS.md` or repo skills.
- [ ] Target version and branch/merge instructions included.
- [ ] Stop condition and deliverables included.
- [ ] Language: Spanish for the handoff file; English for this skill.
