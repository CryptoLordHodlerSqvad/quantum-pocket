# CI

## Dependencies

- Dependencies are dev-only: `@playwright/test` and `@axe-core/playwright`.
- Each dependency is pinned to an exact version (no `^` or `~`) that was published at least 14 days before it is added or upgraded. Check the publish date with `npm view <package> time`.
- `package-lock.json` is committed, and CI installs with `npm ci`.

## Workflows

- `check-fast.yml` runs `scripts/check.sh --fast` on pull requests to `dev`.
- `check.yml` runs the browser suite on pull requests to `dev` as eight `e2e` jobs, one per Playwright project and
  shard (`scripts/check.sh --full --project=<p> --shard=<i>/2`; `check.sh` passes extra arguments to
  `playwright test`). The suite took 43 minutes on the two workers of a single runner; split over eight runners
  each job takes 6 to 8 minutes, about one of setup and the rest Playwright on two workers (#408). Eight jobs leave room under the 20 concurrent jobs of a free account for
  a second pull request. The last job, `full`, needs them all and fails unless every one passed: `full` and
  `fast` are the required status checks on `dev` and the names `tools/squad/gate.mjs` reads. Browsers are cached
  by Playwright version. A failed job is run again alone with `gh run rerun <run> --failed` (or "Re-run failed
  jobs"), which also runs `full` again.
- `deploy.yml` calls `check.yml` (`workflow_call`) on pushes to `dev` and on release tags, then builds, runs the
  smoke tests and publishes only if it passed.
- `matrix.yml` runs the full chapter matrix (`MATRIX=full npx playwright test tests/e2e/matrix.spec.js`: every chapter at every depth on the four projects) on `v*` tags, on demand (`workflow_dispatch`) and on pull requests that change the matrix; the `e2e` jobs of `check.yml` run its reduced slice (one depth per chapter).
- Actions are pinned by full commit SHA, with the tag as a comment. They are upgraded only to releases at least 14 days old.

## Browser tests

- `scripts/check.sh --full` starts `scripts/serve.mjs` on port 4173 through Playwright's `webServer`, serving the repository under `/quantum-pocket/` like GitHub Pages, and stops it at the end.
- Four projects, all with touch: `webkit-it` and `webkit-en` (iPhone 13), `chromium-it` and `chromium-en` (Pixel 7, with the SwiftShader flags `--use-angle=swiftshader --enable-unsafe-swiftshader`).
- The first test is the WebGL2 sentinel (`tests/e2e/sentinel.spec.js`). It is never skipped. If WebKit returns null on a runner, the fix is the runner (headed under `xvfb-run`, or a macOS runner), never removing the test.
- Helpers live in `tests/e2e/helpers/`:
  - `expectNoAxeViolations` (wcag2a and wcag2aa);
  - `trackConsoleErrors` and `expectNoConsoleErrors`;
  - `expectTargetsAtLeast` (44 px);
  - `expectNoHorizontalScroll`;
  - `setTextScale`;
  - `expectStaticFrame`.
  Each helper is proven on `tests/e2e/fixtures/good.html` (must pass) and `tests/e2e/fixtures/bad.html` (must fail).
- Playwright emulates desktop WebKit with a phone profile, not Safari on iOS. Real phones are checked before each release.
