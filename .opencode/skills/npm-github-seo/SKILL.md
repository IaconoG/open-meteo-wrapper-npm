---
name: npm-github-seo
description: "Audits and improves npm + GitHub discoverability (package metadata, keywords, README first screen, GitHub About/topics/social preview, cross-links). Not for website on-page SEO."
---

# npm + GitHub Discoverability

Use when preparing a package or release for npm/GitHub discovery, or when auditing package metadata, README first screen, and repository presentation.

## Scope

- npm registry page and search: `package.json` metadata, keywords, README rendering, links.
- GitHub repository discovery: About description, topics, homepage, social preview, releases, cross-links between repo, package, and docs.
- Explicitly out of scope: website on-page SEO, Core Web Vitals, crawlability, sitemaps, and search-engine ranking.

## Source of truth

- `package.json` — metadata, exports, types, and published files.
- `npm view @scope/package --json` — what is actually published on npm (version, description, keywords, repository, homepage, bugs, exports, types, dist).
- `gh repo view --json nameWithOwner,description,homepageUrl,repositoryTopics` — current GitHub About/topics/homepage state; `gh api` only to inspect fields not exposed by `gh repo view`.
- `README.md` — rendered as both the npm package page and GitHub repository front page.
- Actual source code (`src/index.ts`, build config) to verify claims, formats, supported install commands, and links instead of guessing.

## Checklist

### package.json

- [ ] `name` is unambiguous and matches the published package.
- [ ] `description` states what the package is, for whom, and its main value; include real discoverable terms naturally (no keyword stuffing).
- [ ] `keywords` are relevant, specific, and deduplicated; no unrelated trending terms.
- [ ] `homepage`, `repository`, and `bugs` point to the real repository/issue tracker.
- [ ] `license` matches the `LICENSE` file.
- [ ] `exports`, `main`, `module`, `types`, and `files` expose the intended ESM/CJS builds, declarations, docs, and required files.
- [ ] No dev-only or internal artifacts accidentally included via `files`/`exports`.

### README.md

- [ ] `H1` matches the package name.
- [ ] One-line tagline/value proposition is visible above the fold.
- [ ] 2–3 real badges (npm version, license, types; downloads or bundle size only if useful) with working target URLs.
- [ ] First paragraph states what the package is with natural search terms (for example "TypeScript", "React hook", package domain).
- [ ] Short "Why / What you get" block (3–5 bullets) covers core capabilities and formats.
- [ ] Install section includes every officially supported package manager (`npm`, `pnpm`, `yarn`).
- [ ] Visible links to docs, `CHANGELOG.md`, npm package page, and repository issues.
- [ ] Relative links resolve; examples match the current API.

### GitHub repository

- [ ] About description is concise and includes the primary discoverable terms.
- [ ] Topics are relevant, limited, and cover ecosystem + domain + language.
- [ ] Homepage points to the npm package or documentation site.
- [ ] Social preview image is set when useful and readable at small sizes.
- [ ] Releases have clear tags and notes/changelog links.
- [ ] Repo, npm package, and docs cross-link each other.

## Output

- Present a short plan grouped by surface (`package.json`, `README.md`, GitHub settings).
- Provide exact copy-paste values for every proposed metadata field, keyword list, badge, link, topic, description, and README section.
- Flag items that require manual GitHub UI/`gh` changes and wait for confirmation before applying them.
- Include verification steps (`npm view`, `gh repo view`, link checks, `npm run format:check`) and note if a change is docs/metadata-only.

## Guardrails

- Never run `npm publish`, `git push`, or modify GitHub repository settings (description, topics, homepage, social preview) without explicit confirmation.
- Respect the repository's documentation language rule; add English discovery terms naturally only where needed and do not translate docs wholesale unless asked.
- Do not invent keywords, features, benchmarks, download counts, or badges; every claim must be verifiable in the repo or npm/GitHub.
- Keep edits scoped to discovery/metadata; do not rewrite API docs or code as part of an SEO pass.
