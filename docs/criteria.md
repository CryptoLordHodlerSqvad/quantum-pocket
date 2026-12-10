# Common acceptance criteria

Issues refer to these lists by name instead of repeating them. They apply in full to every issue that cites them.

## Rules for every issue

- Code follows [AGENTS.md](../AGENTS.md): one module per engine (`src/engine/`), one data file per chapter
  (`data/chapters/chNN.json`), text **only** in `i18n/`. `src/engine/` is pure: no DOM, three, `Math.random`,
  `Date.now`, `innerHTML`.
- Physics reference values live in `tests/physics/golden.json`, signed once by the physics reviewer (#11); tests
  read it, never rewrite it. `CODEOWNERS` on `golden.json` and `i18n/` assigns the review to the lead; the physics
  reviewer reviews only the diffs of those files.
- Every pull request: `scripts/check.sh` green in CI; squad review and security clean; for `physics` issues, the
  physics reviewer's APPROVE.
- The lead writes data and texts. The squad never writes player text in code.

## CC: chapter criteria

A chapter code issue is done when the chapter is:

- [ ] playable end to end on WebKit and Chromium, in Italian and English, at all three depths;
- [ ] covered by e2e for the right path, a wrong hypothesis and a resume halfway through;
- [ ] free of console errors;
- [ ] free of axe `wcag2aa` violations on every screen;
- [ ] giving every outcome a text description (`aria-live`);
- [ ] showing only numbers that are engine output (asserted in e2e);
- [ ] reflowing at 320 px without loss, readable with text at 200%;
- [ ] covered by an e2e run with reduced motion;
- [ ] never hiding the focused element under the fixed main button (WCAG 2.4.11);
- [ ] drawing zero frames on a static scene;
- [ ] using controls of at least 44 px, playable with taps only (WCAG 2.5.1, 2.5.7);
- [ ] returning `renderer.info.memory` to baseline when closed;
- [ ] at most 1.5 MB.

## CCont: content criteria

A chapter content issue is done when:

- [ ] the data file has a source (journal, volume, pages) and a grade (documented / recalled) for **every
      anecdote, hypothesis and history card**;
- [ ] "recalled" items are written as such ("Stern recalls...");
- [ ] no item has the grade "to verify" (it fails the check);
- [ ] sources are bibliographic strings shown as they are in every language: journal, volume, pages and year,
      no month or day names (the day of an event belongs in the translated text, as a placeholder);
- [ ] the source line is language-neutral (authors joined with "&", journal, volume, pages, year): the reviewer's
      notes (tables, pages read, caveats) go in a separate `note` field, never shown;
- [ ] `view: then|today` and `translation` fields are present where needed;
- [ ] none of the legends listed in [chapters.md](chapters.md#legends-not-to-use) appears;
- [ ] the forbidden-phrase lint (#7) is green in Italian and English;
- [ ] numbers in texts appear only as placeholders filled by the engines or the data (4-digit years allowed);
- [ ] 3 depths × 2 languages stay within the word cap (introduction: 40 / 70 / 120 words);
- [ ] the physics reviewer approves the diff, with 0 open errors.
