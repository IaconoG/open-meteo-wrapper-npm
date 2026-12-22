# npm + GitHub Discoverability Checklist

| Surface      | Field / section         | What to verify                                                     |
| ------------ | ----------------------- | ------------------------------------------------------------------ |
| package.json | `name`                  | Matches the published package and is unambiguous.                  |
| package.json | `description`           | Clear summary with real discoverable terms; no keyword stuffing.   |
| package.json | `keywords`              | Relevant, specific, deduplicated; no unrelated trends.             |
| package.json | `homepage`              | Points to docs or repository.                                      |
| package.json | `repository`            | Correct repository type and URL.                                   |
| package.json | `bugs`                  | Correct issue tracker URL.                                         |
| package.json | `license`               | Matches `LICENSE`.                                                 |
| package.json | `exports`               | Public entrypoints and ESM/CJS/types conditions are intentional.   |
| package.json | `types`                 | Points to generated `.d.ts`.                                       |
| package.json | `files`                 | Published allowlist includes only intended package artifacts.      |
| README.md    | `H1`                    | Matches package name.                                              |
| README.md    | tagline                 | One line, above the fold, states value proposition.                |
| README.md    | badges                  | 2–3 real badges with working URLs; no noise.                       |
| README.md    | install                 | Lists supported package managers (`npm`, `pnpm`, `yarn`).          |
| README.md    | keywords above the fold | Natural terms in tagline/first paragraph/"Why" block; no stuffing. |
| README.md    | links                   | Docs, changelog, npm package, and issues are visible and resolve.  |
| GitHub       | description             | Concise About summary with primary discoverable terms.             |
| GitHub       | topics                  | Relevant ecosystem, domain, and language topics; focused set.      |
| GitHub       | homepage                | Points to npm package or docs.                                     |
| GitHub       | social preview          | Set when useful; readable at small sizes.                          |
| GitHub       | releases                | Clear tags and notes/changelog links.                              |
