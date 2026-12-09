# Release

## Versions

- Versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html): patch for a bug, minor for a chapter or a feature, major when an old save no longer loads.
- Milestones are versions.

## Release candidate

- When a milestone before v1.0 closes, tag `vX.Y.0-rc.N` on `dev`.
- `scripts/release-check.sh` answers `no-deploy` for a release candidate.

## Release

1. The lead moves the `Unreleased` lines of `CHANGELOG.md` under the new version in the release pull request `dev` → `main`, merged with a merge commit.
2. After the merge, tag `vX.Y.Z` on `main`.
3. `release-guard.yml` runs `scripts/release-check.sh` on the tag and fails if its commit is not on `main`.
   The guard runs the script from the protected `dev` branch and accepts a final tag only on a commit of `main`'s first-parent history, the release merge commit.
4. Publish a GitHub Release with the notes from `CHANGELOG.md`.

## Preview on GitHub Pages

- `deploy.yml` publishes the game at `https://cryptolordhodlersqvad.github.io/quantum-pocket/` on every push to `dev` (#9), so there is always a stable link to try the latest work.
- From v1.0 it also publishes release tags `vX.Y.Z` on `main`.
- Each deploy runs the full check, builds with `scripts/build.mjs`, smoke-tests the build locally, then smoke-tests the live site after the deploy.
- Only the current build is published: older `v/<sha>/` folders disappear. Offline copies are the service worker's job (#10).
