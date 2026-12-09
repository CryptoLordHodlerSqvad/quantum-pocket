When: a step that adds or changes a test, or exposes state to tests.

Test hooks (in the page, read-only)
1. The read-only test hook `window.__game` (#2): `render_game_to_text()` returns a JSON string of the visible state: screen, level, the engine values
   the screen shows, `renderer.info.render` (`frame`, `calls`, `triangles`), `renderer.info.memory`, and the
   console errors seen. Every acceptance criterion is checked here, not on pixels.
2. `window.__game.advanceTime(ms)` advances simulation and animations by exactly `ms` with no real waiting.
3. `?seed=<n>` sets the RNG seed; one stream per purpose (physics never shares a stream with visual effects),
   so adding an animation cannot change a result.

Unit tests (Node)
4. `node:test` and `node:assert` only, files in `tests/unit/`, importing the real `src/engine/` modules.
5. Statistics with a tolerance in standard deviations; floats with a relative tolerance; exact values only on
   integers (counts, indices). `Math.exp/sin/cos` differ across engines in the last bit.
6. Static checks also run here: every i18n language has the same keys and placeholders; no file in `src/engine/`
   imports render, ui, `three` or uses `Math.random`, `Date.now`, `innerHTML`.

End-to-end (Playwright)
7. Projects: WebKit with `devices['iPhone 13']`, Chromium with `devices['Pixel 7']`, against a local static server.
8. First test of the suite: `canvas.getContext('webgl2')` is not null. Never skip it to go green.
9. Drive the game with taps (`page.tap`) and `advanceTime`, then assert on `render_game_to_text()`.
10. Per scene: on a static scene `render.frame` stays the same for 1 s; `calls` and `triangles` under the budget
    given in the task; after closing a level, `memory.geometries` and `memory.textures` return to baseline;
    `forceContextLoss()` then `forceContextRestore()` and the next frame is drawn with state intact.
11. Accessibility: `new AxeBuilder({ page }).withTags(['wcag2aa']).analyze()` has no violations on DOM screens.
    Touch targets at least 44 px, no horizontal scroll, zero console errors, checked by our own asserts.
12. Both languages: run the key flows with `locale` `it-IT` and `en-US`; one with `reducedMotion: 'reduce'`.
13. Screenshots only as regression, never as proof of content. Tests that start a server have explicit timeouts.
14. Never rewrite or empty an existing test file: add new cases in a new file or append.
