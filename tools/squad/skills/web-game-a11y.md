When: a step that adds or changes a DOM screen, a control, a colour or an animation (coder and reviewer).

Controls
1. Touch targets at least 44 x 44 px (`expectTargetsAtLeast(page, 44)`), main action in the bottom third,
   `touch-action: manipulation` on buttons. Every gesture has a tap button (WCAG 2.5.1, 2.5.7).
2. Native `<button>` for actions, never a `div` with a click handler; no `tabindex` above 0. A label is an
   `action.*` i18n key of at most 3 words; an icon-only button has `aria-label` from an i18n key.
3. A label never clips: at 320 px and text at 200 % (`setTextScale(page, 2)`) the text stays inside the button
   (`expectNoClippedLabels`). Labels wrap; never `white-space: nowrap` with `overflow: hidden` on a button.
4. A button at a limit is `aria-disabled="true"`, not `disabled`, so focus is not lost; tests tap it with
   `force: true`. Toggles use `aria-pressed`; disclosures `aria-expanded` with `aria-controls`.
5. Every `<input>` has `aria-label` or a `<label>`; a hidden file input is visually hidden, not `hidden`.
6. Focus is visible on every style background: never `outline: none` without a replacement of 3:1. A focused
   control is not covered by the fixed band (`expectFocusAboveBand`).

Colour and text
7. Contrast 4.5:1 for text, 3:1 for large text, icons and borders that carry meaning, in light and dark and in
   each of the four styles (cyanotype white on blue, plate on black). Check the token pair, not one screen.
8. State never by colour alone: "Holds" / "Does not hold" are words, a wrong instrument says why.
9. Player text only from i18n through `t()`, inserted with `textContent`; numbers through `Intl.NumberFormat`.
   `lang` on `<html>` follows the language switch.
10. No timed text and no text in images or canvas only: what the 3D or a chart shows is also in the DOM.

Announcements and motion
11. One `aria-live="polite"` region per screen, created once outside the redrawn subtree; only its text
    changes, and only at a meaningful change (a verdict, a light change), never per event.
12. `prefers-reduced-motion` or the game's motion setting sets `data-motion='reduce'` (`src/ui/motion.js`); every
    animation and transition has a reduce rule: instant end state, no flash. An e2e runs
    the flow with `reducedMotion: 'reduce'`.
13. Headings in order, one `h1` per screen; `#chapter` resets `scrollTop = 0` and moves focus at a stage change.

Tests
14. `expectNoAxeViolations` (wcag2a, wcag2aa) on each DOM screen in both languages and both themes, plus
    `expectLayout`. `expectNoAxeViolations` waits for every finite CSS animation first (`settleAnimations`): a fading
    stamp gives a false `color-contrast` (#282, #420). An `infinite` animation is not waited for. Never disable an axe rule to go green.

Review: every finding cites the rule number and the line.
