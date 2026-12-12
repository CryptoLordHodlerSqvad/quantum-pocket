# Rules for anyone who writes code here

These rules apply to every contributor, human or model. The dev squad reads the same rules from
`tools/squad/squad.json`; the reviewer checks them at every step.

## Code

- **DRY, KISS, YAGNI.** One source of truth for every rule, constant and string. The simplest thing that works.
  No option, abstraction or wrapper the issue does not ask for.
- **Small files**: at most 300 lines per file (the check enforces a lower limit on code files, see #3).
- **Functions do one thing.** If you need "and" to describe it, split it.
- **No useless comments.** Only a platform constraint the code cannot show, or a link to an issue.
- **English** for code, names, log messages, commits and branch names.
- **Logic separate from drawing.**
  - `src/engine/` is pure: no DOM, no three.js, no `Math.random`, `Date.now` or `innerHTML`; RNG and time are
    injected. It runs in Node and in workers, so it imports only relative paths ending in `.js`.
  - `src/render/` owns three.js, `src/ui/` owns the DOM, `src/workers/` owns heavy computation.
    The engine never imports from `render/` or `ui/`.
  - One module per engine.
- **Data and text out of the code.** One data file per chapter (`data/chapters/chNN.json`). Player-facing text
  lives only in `i18n/` and is read through `t(key, { depth, params })`. The code contains no sentence for the
  player.
- **i18n.** Italian and English, three depths (explorer, enthusiast, researcher). Every language and depth has the
  same keys and placeholders; numbers through `Intl.NumberFormat`, lists through `Intl.ListFormat`, plurals
  through `Intl.PluralRules` (keys `<key>.one` and `<key>.other`), text inserted with `textContent`. English
  texts use British spelling (colours). `*term*` marks only a term with a definition on tap, never a variable
  or emphasis. Button labels (`action.*`) have at most 3 words. A forbidden phrase quoted on purpose (a
  negation, a historical metaphor taken apart) needs an entry in `data/forbidden-exemptions.json` signed by
  the physics reviewer.
- **No CDN, no build step beyond `scripts/build.mjs`.** three.js is vendored in `vendor/three-<version>/`; every
  path starts with `./` because the site lives under `/quantum-pocket/`.
- Never rewrite or empty an existing test file: add new cases.

## Physics

- Nature is computed by the exact engines in `src/engine/`, never written by hand in a chapter.
- **Physics tests are mandatory** for every engine change, against the reference values in
  `tests/physics/golden.json`. Tests read that file; they never rewrite it. A change to `golden.json` needs the
  physics reviewer's approval.
- Statistics are compared with a tolerance in standard deviations; exact values only on integers.
- Forbidden metaphors (measurement as disturbance, conscious observer, spin as a spinning top, wave or particle
  at will, and the rest of `data/forbidden-phrases.json`) never appear in text or in a mechanic.

## Branches and pull requests

- `dev` is the default branch; `main` only receives the release pull request from `dev`.
- One branch per issue from `dev`: `feat/<n>-<slug>` or `fix/<n>-<slug>`. Pull request to `dev`, closing the issue.
- Never commit directly to `dev` or `main`.
- A pull request merges only with the check green, the squad review and security passes clean, and, for
  `physics` issues, the physics reviewer's approval.
- User-visible changes add a line under `Unreleased` in `CHANGELOG.md`.

## How we work

[docs/process.md](docs/process.md): how an issue goes from open to merged on `dev` with the dev squad, the review
and merge rules, and the traps already met. Read it before the first issue.

## Where we are

- The plan is in the milestones (one per version, v0.1 to v1.0, then v1.1) and their issues:
  `gh issue list --milestone <version>`, oldest open milestone first.
- Chapter 1 is playable end to end. The data and texts of chapters 2 to 11 are on `dev`, with most of their
  engines; the classical engines still missing are in #298. The registry `data/chapters/index.json` lists only
  the playable chapters and the next one as `coming`.
- Next: the playable bench and explore of chapter 2 (#42), then the benches of chapters 3 to 11 (#43, #44, #48,
  #49, #50, #53, #54, #57, #58), each built on the per-chapter modules #42 introduces.
- Polish issues (`fix`, `ux`, low findings) wait behind playable chapters.

## Where things are decided

- [docs/requirements.md](docs/requirements.md), [docs/design.md](docs/design.md),
  [docs/chapters.md](docs/chapters.md), [docs/criteria.md](docs/criteria.md).
- The issue's acceptance criteria are the definition of done.
