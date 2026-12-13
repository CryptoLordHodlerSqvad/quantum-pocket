# CI

## Dependencies

- Dependencies are dev-only: `@playwright/test` and `@axe-core/playwright`.
- Each dependency is pinned to an exact version (no `^` or `~`) that was published at least 14 days before it is added or upgraded. Check the publish date with `npm view <package> time`.
- `package-lock.json` is committed, and CI installs with `npm ci`.

## Workflows

- `check-fast.yml` runs `scripts/check.sh --fast` on pull requests to `dev`.
- `check.yml` runs `scripts/check.sh --full` (unit, guards, Playwright on the four phone projects) on pull requests to `dev`; it is the required status check `full` on `dev`; browsers are cached by Playwright version.
- `matrix.yml` runs the full chapter matrix (`MATRIX=full npx playwright test tests/e2e/matrix.spec.js`: every chapter at every depth on the four projects) on `v*` tags, on demand (`workflow_dispatch`) and on pull requests that change the matrix; the `full` job of `check.yml` runs its reduced slice (one depth per chapter).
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
