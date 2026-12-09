When: every step on a game repo (coder and reviewer).

Structure
1. `src/engine/` is pure logic: no DOM, no three, no `Math.random`, `Date.now`, `innerHTML`. Take `rng` and `now`
   as parameters. Import only relative paths ending in `.js`: these modules also run in Node and in workers.
2. `src/render/` owns three.js, `src/ui/` owns the DOM, `src/workers/` owns heavy computation. The engine never
   imports from render or ui.
3. Chapter data in `data/chapters/chNN.json`; player text in `i18n/` (`ui.<lang>.json`, `chNN.<lang>.json`), read
   through `t(key, {depth, params})`. No player
   text in code. Numbers through `Intl.NumberFormat`, plurals through `Intl.PluralRules`. Insert with `textContent`.
4. three.js comes from `vendor/three-<ver>/` through the import map (`three`, `three/addons/`). Never mix versions,
   never a CDN. Every path starts with `./`: the site lives under `/<repo>/` on GitHub Pages.
5. Small files, one job per function, no wrapper with one caller, no comment but the kinds the standards allow.

three.js on a phone
6. Render on demand: a `requestRender()` that sets a flag and schedules one `requestAnimationFrame`. Call it on
   input, resize, asset load, state change and `webglcontextrestored`. Animations keep it alive only while they
   run. Stop when `document.hidden`.
7. Resolution: compute width and height times a capped pixel count yourself and call `setSize(w, h, false)`.
   Never `setPixelRatio(devicePixelRatio)`.
8. Many similar objects: one `InstancedMesh` or `Points` allocated at max size, `setDrawRange` or `count`, and
   `addUpdateRange` for the new part. Set `DynamicDrawUsage` before the first render.
9. Free what a level created: one resource tracker per level, `scene.remove` then `dispose` on geometries,
   materials, textures, render targets. Never dispose shared resources. Reuse vectors in hot loops.
10. Heavy sampling and event generation in a module Worker; transfer the `ArrayBuffer`, not the typed array.
    Drawing stays on the main thread.
11. Game state never lives only in GPU objects: after a lost context the scene is rebuilt from state.

Phone and Safari
12. Canvas container `100svh`; `touch-action: none` on the canvas only, `manipulation` on buttons; bottom controls
    padded with `env(safe-area-inset-bottom)`; touch targets at least 44 px, main action in the bottom third.
13. Every gesture has a tap alternative (buttons for rotate and zoom). No timed text.
14. `history.pushState` on every screen change, handle `popstate`.
15. Save on `visibilitychange` (hidden) and `pagehide`, never `unload`. Versioned save schema, every storage call
    in `try/catch` with an in-memory fallback.
16. Audio unlocks on `pointerup` or `click`, resumes from `interrupted` on return, never awaited by game flow.
    Nothing is conveyed by sound alone. Respect `prefers-reduced-motion`.

