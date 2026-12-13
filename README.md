# quantum-pocket

A web game for the phone that replays the history of quantum mechanics as eleven experiments, from Planck's black
body in 1900 to single photons and electrons in the 1980s. In each chapter you stand in the lab of the time,
weigh the hypotheses people held that year, assemble the apparatus and predict what it will show. Then nature
answers, one event at a time, computed by an exact engine.

**Play:** https://cryptolordhodlersqvad.github.io/quantum-pocket/

The link always serves the latest work merged on `dev`; each release is a `vX.Y.Z` tag on `main` with its GitHub
Release.

**In italiano.** Un gioco per telefono che ripercorre la storia della meccanica quantistica in undici
esperimenti: in ogni capitolo monti l'apparato dell'epoca, scegli un'ipotesi, fai una previsione e vedi cosa
risponde la natura.

- Italian and English, at three depths: explorer, enthusiast, researcher.
- Static HTML and ES modules, no account, no server: Safari on iOS 16.4+ and Chrome on Android. It plays offline
  once loaded, and progress stays on the phone (it can be saved to a file and loaded on another one).

## Status

Version 0.9.0: all eleven chapters can be played from start to end. Not there yet:

- the new look (characters of the time, the four environments, the fonts) of
  [#364](https://github.com/CryptoLordHodlerSqvad/quantum-pocket/issues/364): its colours and fonts are in the
  code, but no screen uses them; one prototype character appears on chapter 3's hypotheses screen;
- the checks before 1.0: performance and memory budgets (#60), a run on emulated phones of every chapter (#61),
  a final physics and UX audit (#62);
- chapters 12 to 17, on quantum computers, planned for 1.1.

## How a chapter is played

1. **The open problem.** A short introduction: the year, the place, what nobody could explain.
2. **Hypotheses.** Cards with the answers proposed at the time, each with the curve or number it predicts.
3. **Bench.** You mount the instruments of the period on a 3D bench. A wrong instrument is answered with a hint of
   the time.
4. **Prediction.** You pick a hypothesis and say what the apparatus will show (a drawing, or a mark on an axis).
5. **Nature answers.** The measurement runs event by event from the engine, never from a script.
6. **Verdict.** Your hypothesis holds or does not, judged on the measured data with its statistical error. A
   hypothesis that fails can be tested again; after repeated failures the game offers help.
7. **Explore.** A free lab around the same object, with challenges.
8. **How it went.** What really happened, who did it, and what came next.
9. **Notebook.** Pages unlocked along the way: anecdotes and details, each with its source.

## Chapters

| # | Year | Chapter | Experiment |
|---|---|---|---|
| 1 | 1900 | Berlin: the black body | Rubens and Kurlbaum's black-body measurements; Planck's law |
| 2 | 1916 | Chicago: light that knocks out electrons | Millikan's photoelectric effect on lithium; Einstein's light quanta |
| 3 | 1911 | Manchester: inside the atom | Geiger and Marsden's alpha scattering on gold; Rutherford's nucleus |
| 4 | 1913 | Copenhagen: the lines of hydrogen | The Balmer lines; Bohr's levels |
| 5 | 1922 | Frankfurt: two silver traces | Gerlach and Stern's silver beam in a magnetic field |
| 6 | 1923 | Saint Louis: the quantum that bounces | Compton's X-rays scattered by graphite |
| 7 | 1927 | New York: electrons on a crystal | Davisson and Germer's electrons on nickel |
| 8 | 1926 | Zurich and Göttingen: where is the electron? | Schrödinger's equation and Born's probability for hydrogen |
| 9 | 1932 | Pasadena: the track that goes up | Anderson's positron in a cloud chamber |
| 10 | 1982 | Orsay: Bell's wall | Aspect, Grangier and Roger's photon pairs and the CHSH inequality |
| 11 | 1986 | Orsay: one quantum at a time | Grangier, Roger and Aspect's single photons in a Mach-Zehnder; Tonomura's electrons |

Titles and years come from `data/chapters/` and `i18n/`; the order follows the registry
`data/chapters/index.json`.

## Physics and sources

- Nature is computed by exact engines in `src/engine/`, tested against reference values in
  `tests/physics/golden.json`. The historical hypotheses are predictions to test, never the physics of the game.
- Every fact, number and anecdote in `data/` carries a source (authors, journal, volume, pages, year) and a grade:
  `documented` when it rests on a document of the time, `told` when it rests on someone's later recollection. The
  game shows a recollection as such ("A recollection, not a document").
- A reconstructed line is drawn in a dashed balloon; real words sit in a solid box with their source and year.
- Where the game makes a choice the sources do not dictate (how many events, how much noise), the data file says
  so in its `note`.

## Run it locally

Node 22.12 or later.

```bash
npm ci
node scripts/serve.mjs            # http://127.0.0.1:4173/quantum-pocket/
```

Checks:

```bash
bash scripts/check.sh --fast      # unit, physics and repository guards
npx playwright install webkit chromium
bash scripts/check.sh --full      # also builds dist/ and runs the browser suite (long)
```

## Contributing

Read [AGENTS.md](AGENTS.md) (the rules for code) and [docs/process.md](docs/process.md) (how an issue goes from
open to merged on `dev`) first. Work lands on `dev`; `main` receives only release pull requests.

- [Requirements](docs/requirements.md): what the game must be, as decided by the author.
- [Game design](docs/design.md): the chapter loop screen by screen, the 3D bench, phone constraints.
- [Chapters](docs/chapters.md): sources, hypotheses, engines and anecdotes for each chapter.
- [Common criteria](docs/criteria.md): acceptance criteria shared by every chapter and content issue.
- [CI](docs/ci.md) and [Release](docs/release.md).
- [Tower](quantum-pocket.tower.yaml): the system map, viewable with
  [Flow Tower](https://github.com/JamesMoriartyDecripto/flow-tower).
- [Changelog](CHANGELOG.md).

## Licence

- Code: [MIT](LICENSE).
- Texts and content (`docs/`, `data/`, `i18n/`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- three.js 0.187.0 in `vendor/three-0.187.0/`: MIT, see its [LICENSE](vendor/three-0.187.0/LICENSE).
- Fonts in `vendor/fonts/` (Newsreader, IBM Plex Mono renamed QP Mono, Caveat): SIL Open Font License 1.1, one
  `OFL.txt` per family; see [vendor/fonts/README.md](vendor/fonts/README.md).
