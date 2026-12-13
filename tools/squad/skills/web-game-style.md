When: a step that adds or changes CSS, a theme, a screen layout or a style of #364 (coder and reviewer).

Theme
1. Colours, fonts, sizes and radii are custom properties in `css/theme.css` `:root`, with the dark values in its
   `@media (prefers-color-scheme: dark)` block. A screen's CSS uses `var(--x)` only: no hex, `rgb()` or font
   name outside `theme.css`. A new token gets a light and a dark value in the same commit.
2. An environment style (Story, Laboratory, Measurement, Notebook) is a set of token overrides on one scope
   (`[data-style='lab']` on the screen root), never a copy of the component rules. Buttons keep one shape and
   size in every style; ink blue `--accent` stays the accent.
3. Type sizes only through `--fs-s/m/l/xl` (rem). Body text never below `--fs-s`. Numbers that change use
   `font-variant-numeric: tabular-nums`.
4. Fonts are vendored files under `./`, loaded with `@font-face` and `font-display: swap`, with a system fallback
   in the same stack; no CDN, no `@import` from another origin. The build stays under 1.5 MB gzipped.

Layout, 360 to 430 px
5. Fluid: widths in `%`, `rem`, `min()`/`clamp()`; no fixed px width wider than 320. Screens use `100svh`; bottom
   controls add `env(safe-area-inset-bottom)`. No horizontal scroll at 320 px with text at 200 %.
6. Leave slack: CI fonts render wider than local ones (about 13 px on a label). A layout that fits by a few px
   locally is red in CI; size boxes by content (`min-width: min-content`, wrapping), not by a measured string.
7. A header with a title and a button wraps at 320 px and 200 % in both languages: Italian strings are longer.
8. Specificity: `#chapter p` beats a single-id rule; write `#chapter #id`. A later file does not undo properties
   it does not repeat: `grep` the selector in `css/` before adding one. One file per screen, under the line limit.
9. A `::before` needs `content`; `margin-top: auto` needs a flex column; `visibility: hidden` keeps its space; a
   fixed band needs `scroll-padding-bottom` measured from its button.

Drawing
10. Data dots and measured points stay sharp: no `filter: blur`, glow, `box-shadow` halo or motion on a datum.
    The datum is sharp; decoration never touches it.
11. A colour that encodes data (light colour, ψ sign) is computed by the engine and paired with a word or
    shape; colour is never the only carrier.
12. Speech balloons: dashed border for a reconstructed line, solid for a real quote with source and year
    (#364). The border style is a token, the balloon text an i18n key inserted with `textContent`.
13. Schematic / 3D: one canvas moved in and back, never a second WebGL context; the switch is a pair of buttons
    with `aria-pressed`, and without WebGL the schematic is the view.
14. Animation only in CSS with a `:root[data-motion='reduce']` rule next to it that sets `animation: none` or
    the end state; nothing a test or the player reads waits on it.

Review: every finding cites the rule number and the line.
