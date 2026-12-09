# quantum-pocket

A phone-first web game about the history of quantum mechanics. Each chapter puts you in a real moment of
discovery, from Planck's black body in 1900 to the single-quantum experiments of the 1980s: you read the open
problem, weigh the hypotheses of the time, assemble the experiment on a 3D bench with the instruments of the
period, predict the result and watch nature answer, one event at a time. Then you explore the object in 3D and
find out how it really went.

Nature is always computed by exact engines tested against known results; the historical hypotheses are
predictions to put to the test, never the physics of the game. Every fact and anecdote carries its source.

**In italiano.** Un gioco per telefono che ripercorre la storia della meccanica quantistica: in ogni capitolo
rivivi una scoperta, monti l'esperimento dell'epoca e vedi cosa risponde la natura, con fisica e storia accurate.

**Status: in development.** Not published yet: the first public release is v1.0 (see the milestones).

- Static HTML and ES modules, no server, no install: Safari on iOS 16.4+ and Chrome on Android.
- Italian and English, three depths: explorer, enthusiast, researcher.
- Plays offline once loaded.

## Documents

- [Requirements](docs/requirements.md): what the game must be, as decided by the author.
- [Game design](docs/design.md): the chapter loop screen by screen, the 3D bench, phone constraints.
- [Chapters](docs/chapters.md): sources, hypotheses, engines and anecdotes for each chapter.
- [Common criteria](docs/criteria.md): acceptance criteria shared by every chapter and content issue.
- [Tower](quantum-pocket.tower.yaml): the system map, viewable with [Flow Tower](https://github.com/JamesMoriartyDecripto/flow-tower).
- [Contributing rules](AGENTS.md).

## License

Code: [MIT](LICENSE). Texts and content (`docs/`, `data/`, `i18n/`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
