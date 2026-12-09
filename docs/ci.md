# CI

## Dependencies

- Dependencies are dev-only: `@playwright/test`, and later `@axe-core/playwright`.
- Each dependency is pinned to an exact version (no `^` or `~`) that was published at least 14 days before it is added or upgraded. Check the publish date with `npm view <package> time`.
- `package-lock.json` is committed, and CI installs with `npm ci`.

## Workflows

- `check-fast.yml` runs `scripts/check.sh --fast` on pull requests to `dev`.
- Actions are pinned by full commit SHA, with the tag as a comment. They are upgraded only to releases at least 14 days old.
