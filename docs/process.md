# How we work

This page is enough to carry the project on alone, whoever you are (a person or a model) and whatever harness you
use. The rules for code are in [AGENTS.md](../AGENTS.md); what the game must be is in
[requirements.md](requirements.md), [design.md](design.md), [chapters.md](chapters.md) and
[criteria.md](criteria.md); the runner is described in [tools/squad/README.md](../tools/squad/README.md). This page
says how an issue goes from open to merged on `dev`, and which traps have already cost us a round.

## Roles

| Role | Does | Does not |
|---|---|---|
| Lead | the tower, the issue and its criteria, data, texts and `golden.json`, one task file per squad step, the live check, review packs, the merge on `dev` | write code, not even one line |
| Dev squad (`tools/squad/`) | coder, reviewer, security, architect, verifier on OpenRouter models from different families | decide design or content |
| Physics reviewer | every fact, formula, date, name and mechanic that claims to teach physics, read on the original sources | design or code |
| Design reviewer | screen flow, layout at 360 px, one-hand use, screenshots | physics or code |
| Owner (James Moriarty) | the OpenRouter key, repository settings, the release to `main` and Pages | |

Code goes only through the squad: if a change is code or CI and you are not running a squad step for it, open an
issue instead. Text, data, YAML and docs belong to the lead.

## Setup

- Node 22.12 or later, `npm ci`, `npx playwright install webkit chromium` (the browsers of the pinned version).
- The flow-tower CLI, for `flow-tower validate` on the tower and for the key. The squad itself is the Node scripts
  in `tools/squad/`. The OpenRouter key is set by the owner on the machine (`flow-tower squad key`), never in the
  repository, an issue, a task file, a review brief or a log; `flow-tower squad key status` says whether one is there. No key:
  stop and ask the owner.
- Before the first commit on a new machine, `git config user.email` is the account's GitHub noreply address: a
  personal address in a public history can only be removed by rewriting protected branches.
- Worktrees go in one folder outside the repository (for example `../wt/qp-<n>`), never inside it.

## An issue, from start to merge

1. **Read the issue and the code it touches.** The criteria are the definition of done, but check that their
   premises still hold: a criterion can be wrong where the code is right (then fix the text of the issue, the
   design and the tower, not the code). Count a general criterion on the chapter's real data before it becomes a
   task; a criterion that is YAGNI for this chapter is struck in the issue with the reason and moved to its own
   issue. Write criteria as effects ("the button is above the fold at 360×640"), not as means.
2. **Domain first.** Any mechanic or text marked physics goes to the physics reviewer **before** it becomes a task:
   on the plan for an engine or a screen, as a dossier on the original sources for a new chapter. After the code
   it is an autopsy. See [Working with the physics reviewer](#working-with-the-physics-reviewer).
3. **Tower first.** If `quantum-pocket.tower.yaml` models what changes, update it with the planned design (nodes,
   edges, `files`, descriptions), validate it (`flow-tower validate quantum-pocket.tower.yaml --json`: 0 errors,
   0 warnings) and commit it before any task file. After the steps, compare tower and code edge by edge.
4. **Branch.** `git worktree add ../wt/qp-<n> -b feat/<n>-<slug> origin/dev` (or `fix/`). Never work on `dev` or
   `main`.
5. **Lead files first.** Data (`data/chapters/`), texts (`i18n/`), `golden.json` and the `CHANGELOG.md` line are
   committed by the lead **before** the steps run, then `bash scripts/check.sh --fast` must be green: a red check
   caused by lead data makes the first squad step red for a reason that is not its own. New player text is
   written as i18n keys in both languages first; the coder only uses the keys, and `state()` exposes keys so e2e
   tests assert on keys, not on wording.
6. **Task files** in `tools/squad/tasks/<n>/NN-<slug>.md` (git-ignored, never committed), from
   `tools/squad/tasks/TEMPLATE.md`, one or two items each. See [Writing a task](#writing-a-task).
7. **Run.** `REPO=../wt/qp-<n> bash tools/squad/steps.sh <n> tools/squad/tasks/<n> "" "<title>"` (the empty argument
   means the write folders of `squad.json`). One commit per green step; it stops at the first red one and a rerun skips committed steps. Read the `Known gaps:` of every
   step. To continue a red step with useful leftovers: undo the wrong part, edit the task, rerun with
   `SQUAD_ADOPT=<paths>`. Never touch a file of the worktree while it runs (the step goes red), and a task edited
   after the coder started is not read: edit between runs. Steps on unrelated files can run in a second worktree
   in parallel and be rebased in after (exclude a symlinked `node_modules` in `.git/info/exclude`).
8. **Check it live.** Green is not done. See [Live check](#live-check).
9. **Pull request** to `dev`, closing the issue, with a line under `Unreleased` in `CHANGELOG.md` for anything a
   player sees. Open it as a draft as soon as the branch is pushed so the CI `e2e` jobs run while you check, and
   mark it ready when your own check is over.
10. **Review and security** on the final commit. See [Review and security](#review-and-security).
11. **Fix steps** for the findings you keep (a new task folder), then pack and run both passes again: any new
    commit invalidates the old passes.
12. **Gate**, then **merge**. See [Merge](#merge).
13. **Cost and clean up.** `node tools/squad/cost.mjs <n>` and post the table on the issue. Then, from the main
    checkout: `git -C ../wt/qp-<n> status -s` and `log @{u}..` both empty, `git worktree remove`, `git branch -d`,
    and stop any test server by port (`fuser -k 4173/tcp 4174/tcp`), not by a saved PID.

A chapter of content only (data and texts, no code) needs no squad step: the schema and the guards already validate
it. Review and security still run, because the gate needs them.

## Writing a task

Most red steps came from a task that left something out. Put in the task:

- the exact files to read first, the `Files:` line with every file the step touches (`+` new, `(optional)`), and
  `Skills: web-game-tests` when the step adds or changes a test;
- the line cap: the repository guard allows **199 lines** per code file (`split('\n').length <= 200`, so the final
  newline counts), not the 300 of `style.maxFileLines`. Above about 150 lines, write the split already decided
  (which function in which new file). A file near the cap is emptied first by a "move, do not change" step;
  `src/main.js` is near it and every change to it starts that way;
- where new test cases go: a new file, so an appended case cannot push an old file over the cap;
- the exact current text of any message, line or call the step changes, and every test that asserts on it: `grep`
  the id, attribute or state in `tests/` (also tests that read a source file as text, and shape lists like
  `'button#sound-toggle'`); for a new schema field, every fixture and every place that builds that object,
  including snapshot writers outside the module;
- which existing cases stay true and why, when a new rule seems to contradict them (the coder does not choose
  between task and tests); which items of a continuation step are already done;
- constants by name and value (`WINDOW_HALF = 0.02`), not as an interval; thresholds read from the engine, never a
  rounded value from the data;
- exact calls where a CSS rule depends on them (`element(doc, tag, id, className)`: the third argument is the id);
- for a UI step, every path that changes the state shown (tap, long-press, drag, 3D, restore, language reload);
- for an e2e step, how the data and i18n files are read (flat keys: `texts['ch01.intro']`) and the Playwright traps
  below. Unit tests in Node never import anything that reaches `three` (no import map): pure rules go in
  `src/chapters/` or `src/engine/` and are imported, the UI wiring is tested by reading the source as text;
- for a validator, a file exported by the real game as a test case.

## Live check

After each UI step and before the pull request:

- Build first (`node scripts/build.mjs dist`), then run the e2e files the change touches on **both** WebKit and
  Chromium (`npx playwright test <files>`); the layout ones fail first on the iPhone 13 profile (664 px high).
  When behaviour changes, `grep` the changed state in all of `tests/e2e`, or run the full suite: locally it takes
  hours on a small machine, so the CI `e2e` jobs are usually the proof.
- A throwaway Playwright script (copied into the worktree, run, removed at once: the coder sees stray files) that
  plays the screen with taps, prints the state and takes screenshots of **every screen touched, with panels and
  sheets open**, on both phone profiles, both languages, light and dark. Look at each one. Chromium needs the
  SwiftShader flags (`--use-angle=swiftshader --enable-unsafe-swiftshader`, as in `playwright.config.js`) for
  WebGL2. Most layout bugs here were visible only in a screenshot: a computed style that is right can still draw
  wrong.
- Measure before you guess: `scrollTop`, bounding boxes, `getComputedStyle(el, '::before')`, line counts
  (height / line-height). Try a CSS fix with `addStyleTag`, or a 3D variant by rewriting the served module with
  `context.route`, before writing the task.
- At 320 px with text at 200 % and in both languages for any header with a title and a button.
- "Fits on screen" is checked in the state after the action too (one instrument mounted, all mounted), not only
  empty. After changing a view constant (yaw, FOV, drop), check the margins on both profiles.
- A "move, do not change" step is proven by the same screenshots before and after, byte for byte.
- Pixel colour is checked on the screenshot (coordinates × device pixel ratio). A 1 px line at the bottom of a
  capture at DPR 2.625 is a capture artefact: retry at DPR 3 before touching CSS.

## Review and security

Work in a private folder (`W=$(mktemp -d)`, the same shell through to the gate), not on fixed names under `/tmp`.
Write the brief `$W/<n>-brief.md` first: the issue text plus the Lead notes described below. Brief and pack go to
an external provider: no credential, private path or personal address in them. The main checkout is on `dev`.

```bash
git -C <main checkout> pull --ff-only          # on dev: pack.mjs diffs against the local dev of that checkout
node tools/squad/pack.mjs --role reviewer --issue <n> --repo ../wt/qp-<n> --brief $W/<n>-brief.md \
  --files <changed files> > $W/<n>-review.md
node tools/squad/pack.mjs --role security --issue <n> --repo ../wt/qp-<n> --brief $W/<n>-brief.md \
  --files <changed files>,<guards they rely on> > $W/<n>-security.md
node tools/squad/run.mjs --role reviewer --node quality.reviewer --task $W/<n>-review.md --issue <n> \
  --repo ../wt/qp-<n> > $W/<n>-review.out 2> $W/<n>-review.err &
node tools/squad/run.mjs --role security --node quality.security --task $W/<n>-security.md --issue <n> \
  --repo ../wt/qp-<n> > $W/<n>-security.out 2> $W/<n>-security.err &
wait
```

- Pack from a clean tree, or there is no `Reviewed commit:` and the gate refuses the pass. Changes outside the
  `review` folders of `squad.json` (docs) need `--paths docs`.
- The brief (`--brief`, there is no `--notes`) replaces the issue: the issue text plus a **Lead notes** section.
  Say which criteria this pull request does, what is already on `dev`, which issues hold the rest, which i18n keys
  are in scope, how many chapters exist, which keys the code builds from an id, that `{formula}` renders a formula,
  and every design decision already taken. Without it the reviewer reopens the same questions every round.
- Pack the files the diff relies on too (a lockfile, the module a finding would reason from). Above 120 KB the
  pack drops whole files; for a content-only chapter the diff alone is enough.
- Every finding quotes a line. Check each one in the code, never on the reviewer's word: the reviewer finds a
  different HIGH on the same code each round, and has been wrong on orders of magnitude, on CSS specificity
  reasons and on "out of scope" items listed in an issue comment. Recompute a contested number in three lines.
  A finding with the right effect and a wrong reason is still real.
- False HIGH: write the line that disproves it into the Lead notes and run the pass once more. Medium and low
  findings do not block: real ones become an issue (one follow-up issue per pull request is fine), the rest are
  answered in the pull request.
- Run both passes again after any commit, including a new scope line written by the physics reviewer.

## Merge

```bash
node tools/squad/gate.mjs --pr <PR> --review $W/<n>-review.out --security $W/<n>-security.out --repo ../wt/qp-<n>
```

A pull request merges on `dev` only when:

- the gate says READY (every CI check passed, mergeable, not a draft, worktree clean at the head, both passes on
  that head with no critical, high or unknown finding);
- you have checked it live as above;
- the physics reviewer approved it if it touches an engine, `tests/physics/golden.json`, a formula or any
  physics text (also the `CHANGELOG.md` line that describes physics);
- the design reviewer approved the screenshots if it changes what a player sees.

Merge with a merge commit (`gh pr merge <PR> --merge`). Never `--admin`, never `--delete-branch` (it deletes the
branch even when the merge fails), never delete remote branches. If `CHANGELOG.md` or `AGENTS.md` conflict
with work merged meanwhile, rebase and keep both sides. Small things that are not a bug or a physics error do not
hold a merge: they become issues. A playable chapter now beats a polished one later.

## Working with the physics reviewer

- Give the reviewer the original sources to read and ask for the dossier **written to a file early and updated**:
  long reviews stop at their turn limit, and the file on disk is often complete when the report is missing.
- Put the limits in the mandate: words per depth (the explorer text stays under 40 words; a placeholder counts as
  one), and lines at 360 px measured on the current screen.
- Text the lead shortens goes back to the reviewer: shortening has inverted meanings. Corrections are reread inside
  their paragraph, where a referent can change.
- The reviewer may edit texts and notes directly, never keys or placeholders. Short keys shown as quotes
  (`askName`, `askBy`) are reviewed like the cards.
- The `review.scope_*` line in `golden.json` says what the reviewer actually read, in the reviewer's own words.
- Recurring errors: a person on a hypothesis card must have held it that year; an anecdote belongs to the moment it
  happened; a famous number may sit in a different paper; a formula is written as its author wrote it that day;
  "proportional" is not "linear"; a source read in translation is paraphrased, not quoted.
- `golden.json` follows the schema `tests/physics/golden.test.js` enforces (`value` or `cases` of numbers only,
  `unit`, `source`, one tolerance above 0, `exact` only for integers): run that test before committing it.

## Known traps

**Environment**
- e2e under local load fail on timing (`expectStaticFrame` on the bench, double tap, 30 s webServer timeouts with
  load above 4). Before blaming the branch, run the same test alone and on `dev` with the same load. In CI, a job
  `cancelled` with exit 143 and no red test was stopped from outside: `gh run rerun --failed`, then the gate.
- The CI suite runs as twelve `e2e` jobs (four projects, three shards) and the `full` job that needs them; only
  `full` and `fast` are required checks. A flaky leg, like the webkit-it axe contrast of #282, is rerun alone with
  `gh run rerun <run> --failed`; the others keep their result.
- A job `cancelled` by `timeout-minutes` with no failed test is the runner, not the change: `gh run rerun <run>
  --failed`, and on `dev` the deploy follows. Every e2e job of a green run stays under 70 % of its 25 minutes; the
  browser download stops at 5 minutes (#472). `install-deps` gets three attempts of 210 s, retried only on a
  timeout: a slow Ubuntu mirror stalled 2 % of them, and the packages already fetched stay for the next attempt (#538). Shard 1 of each project holds the slowest tests: when its test step
  passes 16 minutes, rebalance the specs before raising the limit again.
- GitHub allows 5000 API requests an hour per account, shared by every shell and agent, plus a burst limit. Poll CI
  at most once a minute (`gh run watch <run> --interval 60`), never with the default interval in several shells.
- A failure that does not reproduce under load is not proven absent: probe it (log the page's events, stretch an
  animation) and count. Under 2 CPUs and 2 workers, 330 runs of the bench and ch02 specs passed while a probe of
  the same reset tap failed 2 in 40 (#420).
- `install-deps` exits 100 when any apt source of the runner fails, even one we do not use: the workflows drop the
  runner's `packages.microsoft.com` source first (#420). Read the apt `E:` lines before blaming the network.
- Stale test servers on ports 4173 and 4174 make Playwright fail with `EADDRINUSE`: stop them by port. A copied
  Playwright config on other ports needs `node scripts/build.mjs dist` first. `pkill -f <pattern>` can kill your
  own shell: use `fuser -k <port>/tcp`.
- With the GitHub GraphQL API down (504), `gh issue`, `gh pr checks` fail: use REST (`gh api repos/.../issues`,
  `commits/<sha>/check-runs`, `PUT pulls/<n>/merge`).
- Never `git commit -a` in a squad worktree: a red step leaves the coder's files modified. Add files by name.

**Playwright**
- An element with `aria-disabled="true"` needs `tap({ force: true })`. After `page.reload()` wait for
  `window.__game`; a tap that reloads goes in `Promise.all([page.waitForEvent('load'), tap])`.
- A CDP swipe without timestamps ends with a release velocity, Chromium starts a fling, and the next tap only
  stops the fling: `pointerup` but no `click`, at any delay (#420). Give every touch event a timestamp and rest
  100 ms before `touchEnd` (`swipe` in `helpers/view.js`); never a fixed wait. A tap computed on the edge of an area falls
  outside: tap 2 px inside. Measure a box after `scrollIntoView({ block: 'nearest' })`.
- Two taps at an exact interval: set CDP `Input.dispatchTouchEvent` timestamps, not `waitForTimeout`.
- A headless page never becomes hidden: simulate `document.hidden` and `visibilityState` and fire the event.
  `localStorage.clear()` then `reload()` empties nothing (`pagehide` saves again): leave the page first.
- A second `setInputFiles` with the same file sends no `change`: go through the file chooser like a player.
- Tab does not stop on every button in WebKit: call `el.focus()` in the e2e. WebKit groups Italian thousands
  (1.474), Node and Chromium do not: build expected text in the page with the game's `t()`.
- An animation an e2e watches is stretched with `addStyleTag` (`animation-duration: 60s !important`).
  `expectNoAxeViolations` waits for finite animations (a fading stamp reads as low contrast); a check of a
  colour or an opacity of its own does the same with `settleAnimations`.
- A latency check made of wall-clock gaps on CI measures the runner first: under two Playwright workers and
  SwiftShader on 4 vCPU a blank page with no game stalls 40 to 75 ms, and a fixed 1.3 ms task takes up to 75 ms
  (#416). Measure the game in a way the scheduler cannot fake: ch08 samples three seeded windows and keeps the
  smallest of their largest gaps (a block by the game recurs in each, a stall does not), with every WebGL call
  subtracted (headless WebKit spends 30 ms in `clear`, not only `drawArrays`), and a positive control spec
  that injects 150 ms per sampling request. Never raise the threshold or add retries.
- A touch-to-frame time in headless browsers is mostly the software renderer: in ch08 the first frame after the
  slice touch spent 86 to 1680 ms in `getProgramInfoLog` (SwiftShader linking the clipped shader) and the game's
  handler 4 to 12 ms (#421). Even with every WebGL call subtracted, the next frame still waited 124 to 683 ms on
  Chromium's GPU process. Time pointerdown to the end of the game's click handler (state changed, frame
  requested), best of three seeded touches, with a control that blocks the handler 150 ms.
- Import the rule under test from `src`, never copy it into the test, and prove both branches. A test that cannot
  fail protects nothing: check it once with a mutation or a positive control.

**CSS and DOM**
- `#chapter p` (one id and an element) beats any single-id rule on a `<p>` of the chapter: write `#chapter #id`
  or the box id. When a fix makes a rule start to apply, look for the properties that now apply too.
- A rule in a later stylesheet does not remove properties it does not repeat: `grep` the selector in `css/`.
- A `::before` without `content` draws nothing. `margin-top: auto` needs a flex column. `visibility: hidden` keeps
  its space. A fixed band covers what is below: give it a `scroll-padding-bottom` measured from the button.
- An `aria-live` region is created once outside the redrawn subtree; only its text changes.
- `#chapter` scrolls on its own: reset `scrollTop = 0` when the stage changes.
- An `<input>` needs `aria-label`; a hidden `<input type=file>` opened by `click()` is visually hidden, not `hidden`.

**three.js**
- One canvas: a 3D view inside a DOM screen moves the canvas in and back, it never opens a second context.
- `renderer.info.render.frame` restarts at 0 after a context restore: count frames in our own draw-on-demand loop.
  A "static scene" check waits for the frame number to settle and three `requestAnimationFrame` first.
- `Box3.setFromObject` of a rotated group is far larger than the object: frame on the eight transformed corners.
  `fitToView` caps the scale at 1.5: size small models in scene units, not with the camera.
- The touch areas of the 3D are exposed in the state in CSS px, so tests and scripts tap the real coordinates.
- three 0.186 and later ship no `.min.js` (jsDelivr minifies on the fly): open the npm tarball before deciding.
  The weight of the build is measured gzipped, as Pages serves it.
- Frames per second in emulation are SwiftShader's, not the game's: separate script time from drawing before
  opening a performance issue, and decide on a real phone.

## The unattended runner

`node tools/squad/runner.mjs` works issues labelled `squad:go` with nobody watching, and stops at a draft pull
request (`squad:review`) or with `squad:failed` and the reason in a comment; `squad:running` marks the one in
progress. The four labels exist. Limits are in `squad.json` under `runner` (defaults: $3 and 90 minutes per issue,
two fix rounds). It needs the OpenRouter key on the machine that runs it, set by the owner.

**Do not label issues `squad:go` yet**: the runner branches from `origin/main` and opens its draft against `main`,
while this repository works on `dev` (#339). After #339, use it only for small issues with no physics, no design
and no sensitive area: it has no physics or design reviewer, and its draft pull request still goes through the
live check, the reviewers and the merge rules above. `node tools/squad/runner.mjs --dry-run` shows the queue.

## What reaches main, and when

`dev` is where everything lands, and every push to `dev` deploys the preview on Pages
(`https://cryptolordhodlersqvad.github.io/quantum-pocket/`). `main` receives only release pull requests: the first was v0.9.0, all eleven chapters playable, approved by the
owner, the latest v0.10.0; v1.0 follows when its milestone's exit criteria hold and no bug issue is open. The release steps are in [release.md](release.md), the real-phone checks in
[phone-checklist.md](phone-checklist.md). The release, the first `main` tag and the public link are the owner's
decision.
