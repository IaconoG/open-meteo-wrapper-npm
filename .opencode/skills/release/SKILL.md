---
name: release
description: "Release workflow: version bump, CHANGELOG update, lint/test/build/format checks, and npm pack --dry-run; publish and push only with explicit confirmation."
---

# Release

Use when preparing a new version of `@i-giann/open-meteo-wrapper` or when asked to publish.

## Confirmation rules (mandatory)

- `npm version`, `git push`, tag pushes, and `npm publish` require **explicit user confirmation**.
- The final `npm publish` is **always confirmed by the user**; never publish on your own initiative.
- Work from an up-to-date `main` with a clean working tree. If not on `main`, ask for confirmation before creating or switching branches.
- Never `git push --force` to `main` or rewrite its history.
- Do not commit without explicit confirmation.

## Workflow

### 1. Preconditions

```bash
git status
git branch --show-current
git log --oneline -5
```

- Clean working tree, no uncommitted changes.
- `main` synced with `origin/main` (if a `git pull` is needed, ask for confirmation if it involves a network operation).
- Review that pending changes are documented in `docs/` and `README.md`; if not, run the `docs-sync` skill first.

### 2. Determine the version (SemVer)

- `patch`: fixes with no API change.
- `minor`: new backward-compatible features/parameters.
- `major`: breaking changes.
- Propose the resulting version to the user and wait for confirmation before running the bump.

### 3. Version bump

With version `X.Y.Z` confirmed:

```bash
npm version <patch|minor|major> --no-git-tag-version
```

- Updates `package.json` and `package-lock.json` without creating a commit or tag yet.
- Manual alternative: edit `package.json` and regenerate the lockfile with `npm install --package-lock-only`. Do not edit `package-lock.json` by hand.
- Keep `version` in sync between `package.json` and `package-lock.json`.

### 4. Update `CHANGELOG.md`

- Keep a Changelog and SemVer format.
- Add the `## [X.Y.Z] - YYYY-MM-DD` entry at the top (below the header), with the applicable sections: `Added`, `Changed`, `Fixed`, `Removed`, `Packaging`.
- Describe concrete public changes (parameter names, exports, query modes), not internal details.
- If `package.json` changed (`files`, `exports`, peers), reflect it.

### 5. Mandatory validation

```bash
npm run lint
npm test
npm run build
npm run format:check
```

- `build` regenerates `dist/` (`index.esm.js`, `index.cjs`, `index.d.ts`); do not edit `dist/` by hand.
- Verify that `dist/` remains git-ignored and is not committed.
- Fix any failure before continuing.

### 6. Validate the published contents

```bash
npm pack --dry-run
```

Treat `files` in `package.json` as the source of truth. The current list is:

- `dist/` (ESM, CJS, and type declarations)
- `docs/`
- `package.json`
- `LICENSE`
- `README.md`
- `CHANGELOG.md`

Reject the dry-run if source code, tests, or artifacts not listed in `files` appear. If a new artifact must be published, add it to `files` first and reflect it in `CHANGELOG.md`.

### 7. Commit, tag, and publish (only with confirmation)

1. **Release commit** (if the user confirms): show `git status`, a diff summary, and the proposed message (e.g., `chore(release): vX.Y.Z`).
2. **Tag** (with explicit confirmation):

   ```bash
   git tag -a vX.Y.Z -m "vX.Y.Z"
   ```

   Required format: `vX.Y.Z`.

3. **Push** (with explicit confirmation):

   ```bash
   git push
   git push origin vX.Y.Z
   ```

4. **Publish** (only when the user explicitly confirms):

   ```bash
   npm publish
   ```

   Prefer publishing from an up-to-date `main` with the tag already created. Verify the npm version afterward if the user asks.

## Checklist

- [ ] `main` up to date and working tree clean.
- [ ] SemVer version confirmed by the user.
- [ ] `package.json` and `package-lock.json` share the same version.
- [ ] `CHANGELOG.md` updated with date and correct sections.
- [ ] `npm run lint`, `npm test`, `npm run build`, `npm run format:check` green.
- [ ] `npm pack --dry-run` shows only the paths allowed by `files` (`dist`, `docs`, `package.json`, `LICENSE`, `README.md`, `CHANGELOG.md`).
- [ ] Commit and tag `vX.Y.Z` created only with confirmation.
- [ ] Push and `npm publish` executed only with explicit user confirmation.
