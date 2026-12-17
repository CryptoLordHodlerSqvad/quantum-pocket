# Game design

Written on 9 December 2026. Durations are estimates to test with real people. Where a mechanic touches physics it
is marked **[physics]**: the physics reviewer checks it before it becomes an issue. Chapter numbers follow the
final list in [chapters.md](chapters.md).

Three rules hold everything else:

1. **The bottom third of the screen is touched, the top two thirds are watched.** The thumb reaches the bottom
   without changing grip. The main button is always in the same place, bottom centre, 56 px tall.
2. **Every gesture has a tap alternative.** Drag, rotate and pinch can be replaced by tap-and-tap, ± buttons and
   zoom buttons. It also serves whoever plays one-handed on the bus.
3. **You can stop anywhere.** No timed text, no countdown. The game saves at every screen change and every bench
   change; reopened, it returns exactly there.

## 1. The chapter loop

First play of a chapter: 8-12 minutes, in **three stages** of 2-4 minutes. A stage fits between two bus stops. Each
stage ends at a natural resume point: the screen says where you are ("Stage 2 of 3: the bench") and the main
button offers the next stage.

### Onboarding (#509)

A first-time player is told who they are and what each control does before they need it.

- **Intro.** On the first visit a dialog over the home: three short pages (you are the assistant of the people of
  the time and know only what they knew; the loop of a step; a chapter takes about ten minutes and the game
  remembers where you are). "Skip" on every page. "How to play" on the home opens it again and restarts the guide.
- **Guide.** Chapter 1, from the home button to the end of step 1 (`paschen`): one bubble at a time, one sentence
  about one control, that control outlined. Entries are data (`data/guide.json`), each keyed on screen, stage, step
  id, phase and a control selector by id or data attribute, never on a position. An entry whose control is not on
  screen is passed over. An entry ends when its control is tapped (`until: tap`) or with "Got it" (`until: ack`);
  the controls of later entries on the same screen stay hidden until then. Placeholders in a guide text name label
  keys (`params`), so a quoted label is never copied. The guide ends by itself at the step 1 "Next", and "Skip the
  guide" ends it at once.
- **Rules.** Mechanics only: no text of the intro or the guide says which law holds or how the points will fall.
- **State.** `quantum-pocket.onboarding` in localStorage: absent (new player: intro, then guide), `guide` (intro
  seen, guide running), `done`. A returning player sees neither again unless they tap "How to play". The e2e
  config starts every context with `done`; the onboarding spec starts with empty storage.

### Historical steps (#507, replaces Screens 2, 4 and 5 for a chapter whose data has `steps`)

The owner, 16/12/2026: "If we have to retrace the history, let us really do it: if earlier there were experiments
that did not work, let us do them, so that we see the observations and the reasoning of the time and how they
evolved." A chapter whose data has a `steps` array plays them in order after the story, in place of the hypothesis
cards; its bench, measurement and verdict appear inside the step that needs them. Chapters without `steps` keep
Screens 2 to 5 as written below until their sequence is documented. The data shape is in #507.

- **Each step is framed by its person, place and year**, and the task is given in the terms of the time. The
  player acts at every step, and the act changes from step to step: a bet on a law's curve before the points
  arrive (`bet`), a choice of where to measure (`choose`), the bench with its prediction (`bench`), a bet on
  whether a law follows data already measured (`overlay`).
- **Knowledge of the time.** Every text readable during a step (task, question, conclusion, legend, notebook page
  unlocked so far) uses only what its person knew at that date: no later law or person before its step, no later
  formula presented as theirs, and their reasoning shown as theirs, wrong beliefs included, never corrected in
  advance. Modern knowledge goes only in the step's "How we see it today" layer, shown after the step is done, or
  in a page unlocked by a later step. Replaces the rule that every hypothesis is visible from the start (Screen 2).
- **Nothing revealed early.** No curve, drawing, sample or aid line shows the outcome of a measurement before the
  player has committed. Only the claim under test may be drawn before the data (the law being tested, not the
  data); data are drawn first, then the curves that are judged against them. Replaces: the graph of what each
  hypothesis predicts under each card (Screen 2), the explorer's prediction drawings copied from the cards
  (Screen 4), the hypothesis curve and ghost on the empty chart (Screen 5), the depth sample that stated the
  result, and the aid lines that pointed at the card drawings.
- **Notebook unlock at the player's success.** A page that names or describes a later idea unlocks when the
  player completes the step whose result it describes (`"step"` in the anecdote), never at the story or after a
  failed test. Replaces the moment `read` for such pages and the unlock at a refuted hypothesis's verdict.
- **No position cue.** The idea that holds is where the sequence of measurements leads, not the last card of a
  list (#505); the correct answer of each bet falls on different options from step to step.
- **No screen only repeats.** The second test of a refuted card (one tap, bench already mounted) does not exist
  in a stepped chapter; the prediction is still asked once, at the bench step (#398).
- Every step's numbers come from the chapter's exact engine with that experiment's settings (range, wavelength,
  noise); reconstructed settings and lines are labelled ("Account, not document").

### Stage 1: understand the context (2-3 min)

**Screen 0. Timeline** (5-10 s, vertical thumb scroll, tap on a chapter)
- The timeline is vertical, from 1900 at the top to today at the bottom. Each chapter is a card with the year, a
  photo or drawing of the place, and the chapter's question in one line ("How much light does an oven give off if
  you heat it more?": not the "ultraviolet catastrophe", a name from 1911).
- Fixed at the bottom: **Resume** with the precise point ("Rutherford, the bench"). All chapters can be opened; the
  recommended next one is highlighted.
- The card to play and the **Resume** button always name the same chapter, read from every chapter's save (#426):
  the last one played while it is not finished (in progress or played again); otherwise the first chapter in
  order that is not finished; when every chapter is finished, the last one played. A finished chapter is never the
  one to play while another is unfinished.
- Order per depth (owner, 13/12/2026, #364): the explorer is led through the chronological order step by step,
  with the next chapter recommended; enthusiast and researcher find all chapters open, in any order. A player who
  jumps ahead reads one line on the intro: "here we take X as known, from chapter N".
- Advised, not locked (#387; the lead's decision of 15/12/2026 under the owner's instruction to proceed
  autonomously, reversible by the owner): for the explorer the card to play is highlighted and one line under the
  title explains the order; every card still opens, because a lock only frustrates a curious player and the
  intro line above covers what a jump leaves out. Enthusiast and researcher see no highlighted card and no order
  line; every card opens. The bottom button follows the rule above at every depth: **Resume** on the chapter in
  progress, otherwise **Start** on the first unfinished chapter in order, otherwise **Explore** on the last one
  played, with **Your journey** at the top of the home (#393). A change of depth repaints the home the next time
  it shows; the save is never touched.
- First screens (#402; the lead's decisions of 16/12/2026 under the owner's instruction to proceed autonomously,
  reversible by the owner): the home keeps the order of the story (the data order, on which the prerequisites of
  #388 rely), not the calendar, and says so in one line at every depth (for the explorer merged into the order
  line); one line above the chapters, at every depth, says what the player does: choose a hypothesis of the time,
  set up the experiment, and nature answers. The bottom button of the home sits on a band of page background so
  it never covers half a card. On the depth choice the note that the depth can be changed comes right under the
  question, and the main button names the highlighted depth it confirms (**Play as Explorer**). The hypotheses
  open with the choice before the aid, in the same line ("Pick one to test: start with the most convincing.").
- Finished chapters: tap to go back to "explore"; they stay finished after visiting explore again. "Play again" at the bottom of "How it went" replays from stage 1 and keeps the chapter finished, the explore challenges and the notebook; while replaying the card reads "Again, stage N of 3" with all three segments full (#251).

**Screen 1. Introduction and problem** (30-45 s, reading and one tap)
- At the top the image: the lab, the year, the place. Below, at most three sentences (explorer: 40 words in all;
  enthusiast: 70; researcher: 120). At the bottom, large, the problem as a question.
- Button: **What was known**.
- Researcher only (#391): a quiet **Skip the story** link above the story goes straight to the hypotheses. The
  bench is not one tap away because it tests a hypothesis the player chooses. a **The story** link at the top of the hypotheses
  (researcher only) returns to it; the story's notebook pages are found when the introduction opens, so skipping loses none and marks none
  as seen. Explorer and enthusiast see no skip.
- Where it bores: the wall of text. Avoided by the word cap per depth and a single image that works: a detail of
  the scene is tappable and becomes the first anecdote about the person (section 3).

**Screen 2. Hypotheses and hints** (60-90 s, horizontal swipe between cards, tap to choose)
- The hypotheses of the time are **person cards**: portrait, name, year, the idea in one sentence, and a real
  sentence of the time with its source in small print. The people of the chapter talk to the player as their
  collaborator (section 3, Characters). Under each card a small hand-drawn graph of **what that
  hypothesis predicts** (for Thomson: many small deflections, almost none beyond 90°).
- Hints and thought experiments are notes pinned to the card that suggested them; they open with a tap, one at a
  time.
- Wrong hypotheses have the same graphic dignity as the right one: they are serious ideas. No card is marked
  "right".
- Button under the visible card: **Put it to the test**.
- Where it bores: reading four cards in a row. Avoided by showing the prediction graph first, readable without
  reading, with the long text behind a tap.
- Where it blocks: not knowing which to choose. There is no wrong choice: any hypothesis leads to the bench, and
  the wrong ones are discarded by the player's own hands. One line says so: "Not sure? Start with the one that
  convinces you most".

### Stage 2: the bench and nature (3-4 min)

**Screen 3. Choose and assemble** (60-120 s, tap to pick, drag or tap to place, one finger to rotate). Details in
section 2.
- At the top the 3D bench, at the bottom a drawer with the instruments of the time (4-6, some useless for that
  experiment).
- Button: **Ready** (active as soon as the bench has a source and a detector: an unsuitable setup can be tried too).
- Where it blocks: not knowing what to mount. Aid ladder, never a dead end:
  1. after 20 s without action, the free slots on the bench pulse gently;
  2. after an unsuitable setup, nature answers with a hint of the time;
  3. after two useless answers in a row, **Ask Geiger** (or the chapter's protagonist) appears: a first-person
     suggestion, with the historical sentence where one exists;
  4. at the third, **Show me**: the right instruments fly to their place. No penalty, no mark.

**Screen 4. Predict** (10-30 s, one tap or one drag of a single mark)
- The empty detector appears on the bench. The player states what they expect with **one gesture**:
  - explorer: chooses among **three drawings** of the outcome (large thumbnails). They are the hypotheses of the
    time; where there are two, the third drawing is "I don't know"; where there are three, "I don't know" is a
    tappable line of text under the drawings;
  - enthusiast and researcher: place **a mark on an axis with its unit written**. The drag has a tap alternative
    with ±. Between the two depths the texts and the step size change, not the gesture.

Prediction form chapter by chapter. All **[physics]**.

| # | Explorer: three drawings | Enthusiast and researcher: axis and unit |
|---|---|---|
| 1 | Points rising in a straight line with temperature; points flattening (Wien); I don't know | Intensity at the new temperature, in multiples of that measured at a reference temperature. Reference high, 1000 °C, as in Rubens and Kurlbaum's graphs, which normalise all curves at 1000 °C; the signal is proportional to the difference between the black body and the thermopile at 20 °C, so near room temperature the ratio loses meaning. Rock salt, 51.2 μm: at 1500 °C Wien gives 1.12 times the value at 1000 °C, Planck 1.52 |
| 2 | Energy growing with intensity and arriving late (wave); energy growing with frequency, nothing below a threshold (Einstein); I don't know | Maximum electron energy at a given frequency, in eV |
| 3 | No alpha beyond 90° (Thomson); some come back (central charge); I don't know | Alphas beyond 90° per million (Rutherford 8.5 on the 1913 foil; per 10 000 it would be 0.085, below one step) |
| 4 | Continuous rainbow (classical); separate lines (Bohr); I don't know | Position of the next line, in nm |
| 5 | Continuous smear (classical); two traces (Bohr, m = 0 excluded); I don't know | Distance between the outer edges of the trace at its widest point, in mm (0-0.3, steps 0.02 and 0.01, start 0.1; engine 0.15 at 660 m/s, fig. 5 of 1922: 0.20). It separates the shape, not the hypotheses |
| 6 | Peak in the same place (classical); shifted peak (bouncing quantum); I don't know | Scattered wavelength at the chosen angle, in pm |
| 7 | Peaks fixed at the same angle for every voltage (the transparent directions Davisson and Germer expected); a peak that moves with the voltage (de Broglie); I don't know. Both drawn as the peak's angle against the voltage, 30-70 V: a flat line at 50° and the engine's arcsin(λ/d) | Peak angle at 54 V, in degrees from the incident beam (20-90, steps 5 and 1, start 75; engine 50.9, Table I of Phys. Rev. 30: 50) |
| 8 | All at one distance (Bohr's circle); a mist with no points (Schrödinger's charge); points piling up, dense near the nucleus (Born); "I don't know" as text (#53) | Out of 100 position measurements in the ground state, how many fall farther than 53 pm (the Bohr radius). Bohr: none, all on the ring; Born: 68 on average (P = 0.676 beyond 53 pm with reduced mass, 1 − 5e⁻² at a0); Schrödinger's charge: no points, 68 % of the charge |
| 9 | Electron coming down from above like cosmic rays; light positive particle going up; proton (three hypotheses, "I don't know" as text). Each drawing is the track in the chamber as that hypothesis would draw it: the electron curving more below the plate, the positive curving more above and going on, the proton stopping just above the plate. In the photo of 2 August 1932 the track curves more in the upper half: the particle goes up | Visible length of the track above the plate, in cm (0-7, steps 0.5 and 0.1, start 1, one decimal; the question quotes the upper radius from the engine, 5.0 cm). A proton with that curvature would have 0.27 MeV and stop in less than half a centimetre of air (Anderson 1933: about 5 mm; NIST PSTAR today: 0.38 cm); the visible track is 5 cm, at least ten times as much (Anderson, Phys. Rev. 43, 491) |
| 10 | S stays below the wall (local: a flat line at 2, the most any local theory reaches); S passes the wall (quantum: a flat line at the engine's 2√2); I don't know. Both drawn as the estimate of S (0 to 4) against the pairs measured (log scale, 8 to 2048) | Value of S, from 0 to 3 (pure number: the axis says so; steps 0.1 and 0.01, start 0; engine 2.83, Aspect 1982 2.697 ± 0.015) |
| 11 | Full oscillations, as without the plate (Einstein's proposal: the path read and V = 1); lower oscillations, not gone (Wootters and Zurek: the engine's V = \|cos φ\|); I don't know. Both drawn as one detector's clicks per step (0 to 40) against the path difference, 0 to 2 wavelengths, with the plate at 45° | Visibility V of the oscillations with the plate at 45°, from 0 to 1 (steps 0.05 and 0.01, start 0.3, two decimals; engine 0.71, Schwindt, Kwiat and Englert 1999 fig. 2: about 0.7) |

- Never a freehand curve: it is a path gesture, hard one-handed and excluded by WCAG 2.5.1 as the only way.
- The prediction locks with a tap and becomes a **ghost** on the detector: it stays over the result. This is the
  step that makes people learn (predict before you see).
- "I don't know" is allowed and not punished: you just watch, and the game notes it without judgement.
- One line (above the choices; below the axis controls, which must stay above the fold) says that the question asks what the player expects, not what the
  hypothesis under test says (`chapter.predictNote`).
- **Asked once per play** (#398). The first locked prediction stands until "Play again": testing another
  hypothesis after a refuted one goes from the bench straight to the measurement with the same ghost, a retest
  of a refuted card never reaches the bench (#397), and a reload keeps the prediction (the snapshot's
  `prediction`; a reload during the measurement resumes on the bench, not on the question). "How it went" shows
  that first prediction. On a later test the verdict names it as the prediction made for the first test
  (`chapter.outcome.earlierAgrees`, `earlierDiffers`, or `earlier` before a number line), never "it went differently"
  beside a stamp that holds (#481). Changing it after seeing the data would turn the prediction into a reading.
- **Prediction against measurement** (#398). Beside the stamp, every verdict (holds or not) carries one line,
  `verdict.outcome`, computed at the verdict from the same measured data the judge used, never written in a
  chapter file. No points and no badge: it compares the player with nature, never with the card being tested.

| Prediction | Measured value (engine) | Line |
|---|---|---|
| A choice with a hypothesis (every chapter) | that hypothesis judged by the kind's own judge on this run's data | `chapter.outcome.agrees` or `.differs`, with the choice's label |
| "I don't know" | none | `chapter.outcome.unknown` |
| A number, ch01 | the measured point at the axis temperature (1,400 °C) and its σ, the engine's noise | `ch01.outcome` + `chapter.outcome.within` or `.outside` |
| A number, ch02 | K_max of the violet light (the axis wavelength) on lithium, from the run's points; exact | `ch02.outcome` |
| A number, ch03 | alphas beyond 90° in the run's million, ± √N (Poisson) | `ch03.outcome` + within or outside |
| A number, ch04 | wavelength of the recorded photons of the axis's `next` line (n = 6); exact | `ch04.outcome` |
| A number, ch05 | separation of the traces at their widest point, the engine's value the plate is drawn with; exact | `ch05.outcome` |
| A number, ch06 | the highest reading of the scan at the axis angle (90°), on the 0.2 pm scan grid; no σ | `ch06.outcome` |
| A number, ch07 | the highest reading of the scan at the axis voltage (54 V), on the 2.5° scan grid; no σ | `ch07.outcome` |
| A number, ch08 | measurements beyond the axis radius (53 pm) out of 100, ± the binomial √(N p (1 − p)) with p measured | `ch08.outcome` + within or outside |
| A number, ch09 | the visible track length above the plate, the third measurement of the photograph; exact | `ch09.outcome` |
| A number, ch10 | S and its error from all the pairs, the estimate the judge uses | `ch10.outcome` + within or outside |
| A number, ch11 | V and its error from all the photons, the estimate the judge uses | `ch11.outcome` + within or outside |

  "Within" is computed: |predicted − measured| ≤ the 1σ error shown, on the values rounded to the decimals shown (plus 1e-9 for float noise), so the line never contradicts its own figures; numbers are shown
  with the axis decimals (two where the axis gives none) through `Intl.NumberFormat`. Chapter 1 asks at 1,400 °C,
  a temperature Rubens and Kurlbaum measured, and the comparison is made there; the gap line under a refuted card
  names the point of largest disagreement (the hottest, 1,474 °C), and says so ("Largest gap at ...").
  Where the engine gives the value with no noise, or as a reading on a fixed scan grid (ch02, ch04 to ch07,
  ch09), the line shows only the two figures, with no error and no within/outside sentence: a σ of zero would make
  "inside the error bar" mean "equal to the last digit", which says nothing a player can read off the figures.

**Screen 5. Nature answers** (30-60 s, watching; tap to speed up)
- The experiment runs on the exact engine and is seen one event at a time (section 2). The pace rises by itself:
  the first 10 events slow, one at a time with sound; then 10 per second; then hundreds. A held touch speeds up,
  **Pause** stops.
  Chapter 1 measures 8 points, not events: one every 700 ms with its tick, verdict at 6.3 s, only **Pause**. The
  rising pace, the held touch and the worker start with the first chapter of many events (#31, #220).
- Beside it, the growing count (histogram, spectrum, counter) with the prediction ghost and the chosen
  hypothesis's prediction over it.
- Chapter 2 (#42, physics reviewer and designer 12/12/2026, essential version): no 3D on this screen. Light after
  light: red at full intensity 3 s, green at full intensity 1.5 s, very faint violet 3 s with electrons at Poisson
  instants (game rate 3 per second, first one possible at once). Above the chart, in place of "N points of 8": a
  24 px colour square, the light's name ("Red light, full intensity") and the electron count (28 px), one tick and a
  short flash of the number per electron (no flash with reduced motion). `aria-live` only at a light change, the
  first electron and the end, never per tick. Chart: maximum energy in eV against light frequency in THz; Einstein's
  line drawn only from the threshold ν0 up (no flat segment at zero: below the threshold nothing comes out);
  red and green as an empty cross on the frequency axis labelled "no electrons", never a full dot at K = 0; the
  wave hypothesis draws no K curve (it gives no numerical law) and is judged on the comparison: brighter red gives
  zero, faint violet frees electrons at once. Counting single electrons is a modern rendering: Millikan measured
  currents.
- Chapter 3 (#43, lead with the physics review 13/12/2026, essential version): no 3D on this screen. A million
  alphas (`experiment.alphas`) through the 1913 gold foil; every deflection beyond the smallest 1913 angle comes
  from the engine one alpha at a time (Rutherford single scattering), the other alphas are drawn with the compound
  width. Above, a 2D top view (decorative): source on the left, gold foil in the centre, the circle where the
  screen can stand; a thin track and a dot on the circle for every alpha of the first 30, then for one alpha per
  frame and for every alpha beyond 30°; the last 20 thin tracks stay, the dots stay. An alpha beyond 90° leaves a
  thicker accent track that stays until the chapter is left (section 5, detail 16). Under the box: "Tracks are a
  drawing: Geiger and Marsden saw only flashes." Automatic acceleration: one alpha every 500 ms for the first 10 (a
  tick each), 10 a second for 2 s, then the rate grows four times every second up to the million (about 15.5 s);
  at every alpha beyond 90° the firing stops, 2 s for the first and 600 ms for the next ones, with a tick.
  **Pause** stops; the held touch stays in #220. Count row: alphas fired and how many came back. `aria-live` at
  the first alpha beyond 90° (with its angle) and at the end, never per alpha. Chart: alphas per million beyond the
  angle (log scale, 0.1 to 100 000) against the deflection angle (0-150°): the chosen hypothesis's curve
  (Rutherford's N·(π/4)ntb²cot²(φ/2); Thomson's N·e^(−φ²/θₜ²), which falls off the chart before 4°), the
  prediction ghost as a short mark at 90° or the other drawing's curve; at the end, the measured counts beyond each
  1913 angle with their Poisson error bars. The verdict is on the count beyond 90°, within 4σ of each hypothesis's
  expected count (Thomson's is about 10^−5100 in a million: one alpha beyond 90° rules it out); the gap names the
  count and the ratio to Thomson as a power of ten from the engine, in words.
- Chapter 4 (#44, lead and physics review 13/12/2026, essential version): no 3D on this screen. The plate is a chart:
  wavelength 380-700 nm left to right, height along the slit upwards (no unit). 60 photons from the engine, one at a
  time with a tick: the first 10 every 300 ms, then every 100 ms, the verdict 700 ms after the last. Each lands at
  the vacuum wavelength of a Balmer line n = 3-9 from the engine (four visible, three in the near ultraviolet), at a
  random height. Each photon picks its line with the same probability (the counts vary with the seed): the model
  gives no intensities (Bohr's open problem), so the game invents none. Bohr's prediction is a thin vertical line at each engine line, the classical one a flat line
  across the plate (light at every wavelength); the mark of the prediction axis is a dashed vertical line. Above the
  plate "60 photons"; `aria-live` at the first photon of each line ("Line at 656.5 nm") and at the end, never per
  tick. Judge: Bohr holds when no photon falls between the lines, the classical card only if some do (a continuous
  spectrum would put almost all of them there). Gap text: the photon count and the number of lines, none in between.
  Prediction (Screen 4): the explorer chooses between the two thumbnails on the same axes (flat line, spikes at the
  lines); enthusiast and researcher place a mark in nm on 380-440 (steps 2 and 0.5, start 430), the question quotes
  the first three lines from the engine (656.5, 486.3, 434.2 nm), the fourth is 410.3 nm.
- Chapter 4, moment of wonder (#44): when Bohr holds, under the wonder text "Tap a line" and one 48 px button per
  line, "656.5 nm" with a colour square (ultraviolet ones grey, "397.1 nm, ultraviolet"). A tap shows the **level
  ladder** of that line: levels from the engine E_n = −13.6 eV/n² from n = 1 to the line's upper level (at least
  6), labels on n = 1, n = 2 and the upper level, an arrow from the upper level to 2, then "From level 5 to level 2:
  2.86 eV, 434.2 nm" and the levels text. A second tap on the same line shows the **orbits**: circles of radius n²
  a0/μ from the engine up to the upper level, the jump as an arrow, labelled "Bohr model, 1913", with the orbits
  text; a third tap goes back to the ladder, another line opens its ladder. `aria-pressed` on the line buttons; one
  polite live line says what is shown. Franck and Hertz stay text: no simulation.
- Chapter 5 (#48, lead acting as physics reviewer 13/12/2026, essential version): engine key `stern-gerlach` (the
  registries are keyed by engine, and chapters 10 and 11 say `qubit`); no 3D on this screen. The plate is a chart: along the slit −0.6 to +0.6 mm left to right, deflection −0.15 to +0.15 mm upwards. 240 silver atoms
  (`experiment.atoms`), one at a time with a tick: the first 10 every 300 ms, then one every 25 ms. Each atom leaves
  the oven with a random orientation (cos θ uniform, as for the classical band) and the qubit engine measures it
  along the field: up with probability (1 + cos θ)/2, so half and half. It lands at a random point along the slit, on
  its trace at plus or minus half the separation: the engine's 0.146 mm at 660 m/s at the widest point, falling as
  1 − (2x/1.1 mm)² along the 1.1 mm trace, so the two traces close at the ends like lips. The lips are a drawing of
  fig. 5: only the widest point is computed; attraction and repulsion are drawn equal; one speed, no beam width.
  Until the last atom the deposit is pale (`--text-2`); then the plate develops (section 5, detail 17): the points
  darken to `--text` in 1.2 s (instant with reduced motion), "Plate developed" replaces the count line and the
  verdict comes 1.2 s later. Bohr's prediction is the outline of the two lips, the classical one the same lens
  filled with vertical hatching (the uniform band); the prediction mark is a dashed vertical segment at the centre,
  from −value/2 to +value/2. After the verdict, under the chart, "Widest point: traces 0.15 mm apart" from the
  engine. `aria-live` at the first atom of each trace and at the development, never per tick. Judge: Bohr holds when
  no atom lies strictly between the two traces, the classical card only if some do. Gap text: the atoms, how many
  up and down, none in between. Prediction (Screen 4): the explorer chooses between the hatched lens and the two
  lips on the same axes; enthusiast and researcher place a mark in mm.
- Chapter 6 (#49, lead acting as physics reviewer 13/12/2026, essential version): no 3D on this screen. The
  spectrometer stands at 90° from the beam (the prediction's angle) and scans the wavelength from 69 to 77 pm in
  steps of 0.2 pm: 41 readings, one intensity value each, as Compton measured (section 2). The first 10 every 300 ms
  with a tick (pitch from the position on the scan), then every 100 ms, the verdict 700 ms after the last, as chapter
  4. Each reading is the engine's spectrum of graphite at that angle: the unshifted line at λ0 = 70.8 pm and the
  shifted line at the engine's λ′ (73.23 pm at 90°), each a Gaussian of σ 0.3 pm and the same width, so that heights
  compare weights; the weight of the unshifted line is the engine's `unshiftedFraction` (Thomas-Fermi atom, 12 % for
  graphite at 90°); a flat background of 0.08 and seeded Gaussian noise of 0.015 of a whole line (Compton's points are
  "a little erratic"). Chart: intensity (no unit) against wavelength in pm, 69-77; the chosen hypothesis's curve is
  one whole line on the background, at λ0 for Thomson, at λ′ for Compton (his free electron gives no unshifted line:
  the measurement shows a small one, which the wonder explains); the ghost is the other drawing's curve or the axis
  mark as a dashed vertical line. Count row "41 readings"; `aria-live` at the first reading ("Spectrometer at 90
  degrees, from 69 to 77 pm") and at the last ("Highest reading at 73.2 pm"), never per reading. Judge: a hypothesis
  holds when the highest reading falls within 0.5 pm of its line (λ0 for Thomson, λ′ for Compton). Gap text: the
  peak, its distance from λ0, and λ0.
- Chapter 6, moment of wonder (#49): when Compton holds, right under the stamp (so the chart stays in sight on a
  phone) "Turn the detector to another angle." and three 48 px buttons 45°, 90°, 135° (`experiment.angles`, the
  November 1923 angles; `aria-pressed`, 90° at first; two per row when large text needs it); then the wonder text and
  the unshifted line in one paragraph (`ch06.unshifted`, today's view). A tap redraws the chart at once
  with the 41 readings of that angle (same seed, no animation) and Compton's line at the new λ′, and one line from
  the engine reads "135°: shift 4.14 pm, scattered line at 74.94 pm"; one polite live line says the highest reading.
- Chapter 7 (#50, lead acting as physics reviewer 13/12/2026, essential version): no 3D on this screen. The event is
  a reading of the collector as Davisson and Germer took it, not a single electron: the engine's `collectorCurve` is
  a relative current, and a beam 25° wide moving a few degrees cannot be located from a few hundred electrons. The
  collector scans the colatitude from 20° to 90° in steps of 2.5° (29 readings) at each voltage of `run.voltages`,
  54 V (the prediction's), then 64 V, then 44 V: 87 readings. Each reading is the engine's current at that angle and
  voltage (a cos θ background, the first-order beam at arcsin(λ/d) with d = 2.15 Å, 25° wide at half height,
  7 times the background at 54 V and weakening away from 54 V by a Gaussian of 7 V) plus seeded Gaussian noise of
  0.015; the noise of a reading depends only on the seed, the voltage and the angle, so the same voltage always
  gives the same scan. Pace of chapter 4: the first 10 every 300 ms with a tick (pitch from the angle), then every
  100 ms, the verdict 700 ms after the last. Count row "54 V: 12 readings" (the current scan). Chart: current (no
  unit, 0 to 5) against the angle from the incident beam in degrees, 20-90; every reading is a point, and the
  readings of each scan are joined by a line, solid for the first scan, dashed for the second, dotted for the third;
  under the chart one legend item per scan started ("54 V") with the same line. The chosen hypothesis is drawn as
  vertical lines: de Broglie one per run voltage at the engine's arcsin(λ/d) (50.9°, 45.5°, 59.3°), the transparent
  directions one line at 50° (`experiment.peakColatitudeDeg`, the beam Davisson and Germer measured at 54 V, which a
  fixed direction would keep at every voltage). The ghost is the other drawing's lines, or the prediction mark as a
  dashed vertical line. `aria-live` at the first reading of each scan ("Collector at 54 volts, from 20 to 90
  degrees") and at its last ("54 volts: highest reading at 50 degrees"), never per reading. Judge, on the highest
  reading of each scan (the first one on ties): the transparent directions hold when the three highest readings
  sit at the same angle; de Broglie holds when each lies within `run.toleranceDeg` (5°) of arcsin(λ/d) at its
  voltage. 5° is one grid step plus the pull of the sloping background, which moves the top of the 44 V curve to
  57.8° (the engine's line is at 59.3°); on 20 000 seeds de Broglie always holds and the transparent directions never
  do. After the verdict, under the chart, "Highest readings: 50° at 54 V, 45° at 64 V and 57.5° at 44 V" (the list
  through `Intl.ListFormat`). Gap text: how far the highest reading moved from one voltage to another.
- Chapter 7, moment of wonder (#50): when de Broglie holds, right under the stamp "Change the voltage." and a − slider
  + for the voltage, 30-70 V in steps of 2 (`experiment.sweep`), 54 at first, 48 px controls. A change redraws the
  chart at once with the 29 readings at that voltage (same seed, no animation) and de Broglie's line at arcsin(λ/d);
  the ghost only at 54 V. One line from the engine reads "48 V: wavelength 1.77 Å, peak at 55.4°"; below the
  first-order threshold (32.5 V, where λ = d) "30 V: wavelength 2.24 Å, longer than the 2.15 Å between the rows: no
  beam", and the chart shows the background alone. One polite live line says the highest reading. Then the wonder
  text and its "Tell me more".
- Chapter 8 (#53, lead acting as physics reviewer 13/12/2026, essential version): no 3D on this screen. 100
  position measurements of hydrogen in the ground state (`prediction.axis.params.count`), each on a different atom,
  from the exact sampler of the atom engine on the seeded physics stream (the stream of the worker: the first 100
  points of the explore cloud of 1s are these). The chart is the distance from the nucleus, 0-400 pm left to right
  (`experiment.distance`), and the measurements pile up as dots in 10 pm bins, one dot per measurement, never a line
  between them; a dotted vertical line at 53 pm (`axis.params.radius`). The first 10 every 300 ms with a tick (pitch
  from the distance), then every 100 ms, the verdict 700 ms after the last, as chapter 4. The chosen hypothesis's
  drawing: Bohr's circle is a vertical line at the engine's Bohr radius (52.92 pm); Schrödinger's charge and Born's
  probability draw the same curve, the expected measurements per bin from the engine (100 × 10 pm × r²R₁₀², reduced
  mass): the two readings share the density and differ only in what one measurement gives. Thumbnails on the same
  axes: the line, the curve, and for Born the expected dots without the curve (rounded per bin, 100 in all). The ghost
  is the other drawing's curve or, for an axis mark, a legend line only (a count has no place on a distance axis).
  Count row "37 measurements, 25 beyond 53 pm"; `aria-live` at the first measurement ("First measurement: 60.3 pm
  from the nucleus") and at the last ("100 measurements: 70 beyond 53 pm"), never per tick. Judge: Bohr holds only if
  every distance is within 0.5 pm of the Bohr radius; Schrödinger's charge only if every atom gave the fraction of
  the electron beyond 53 pm that the density predicts (0.68), and each outcome is one whole electron, 0 or 1 beyond;
  Born holds when the count beyond 53 pm is within 4σ of 100 · P(r > 53 pm) = 67.6 (σ 4.7; seeds 1-1000 give 53 to 80).
  Gap text per hypothesis with the counts. When Born holds: the stamp, the wonder, "On average the equation gives 68 in
  100 beyond 53 pm" (the engine's 67.6 rounded; `golden.json`) and the modern note (an ideal experiment, not one of
  1926), each with its "Tell me more". The 2s state and its empty shell are in explore. Prediction (Screen 4): three
  drawings for three hypotheses, so the explorer's «I don't know» is a line of text under them; enthusiast and
  researcher place a count from 0 to 100 (steps 5 and 1, start 50).
- Chapter 9 (#54, lead acting as physics reviewer 13/12/2026, essential version): no 3D on this screen, and the
  event is the photograph of 2 August 1932 measured as Anderson measured it. A 2D drawing of the chamber, 14 cm
  across, with the lead plate (6 mm) across the middle and the field into the screen as small crosses; the track
  appears whole at once (a cloud chamber records it all together), droplets every 0.15 cm with a seeded jitter for
  the look only. Geometry from the data (`experiment.crossing`, measured by the lead on fig. 1): the straight piece
  inside the plate crosses its middle line at x −0.5 cm, tilted 12.5° to the right; the lower half, radius 14.0 cm
  (Hρ 2.1·10⁵ G cm over 15 000 G), runs from the chamber's edge to the plate (6.5 cm); the upper half, radius 5.0 cm,
  runs 5 cm (`experiment.trackAboveCm`) and fades, as in the photograph, where it leaves the lit layer. A positive
  charge going up turns left, as in fig. 1. Then three measurements every 900 ms, each a line under the drawing and
  a polite live line: "Below the plate: radius 14.0 cm", "Above the plate: radius 5.0 cm", "Track above the plate:
  5.0 cm"; count row "2 measurements on the photograph". The verdict 700 ms after the third. Judge: the exit side is
  the one with the smaller radius (lead only takes energy away); the electron coming down holds only if the upper
  radius is the larger; the light positive particle holds if the exit is above and the track above is longer than a
  proton's range at the upper momentum (range-air engine, 0.38 cm); the proton holds if the exit is above and the
  track is no longer than that range. The chosen hypothesis is drawn over the photograph as a line: the electron as
  the track mirrored across the plate (tight below), the positive as the track itself, the proton as the lower half
  plus 0.38 cm above the plate. The ghost is the other choice's line, or the predicted length as a dashed arc on the
  upper circle from the plate. After the verdict, "Momentum 63.0 MeV/c below the plate, 22.5 MeV/c above it". Gap
  texts: for the electron the gain it would need in the lead (40.5 MeV/c), for the proton its kinetic energy
  (0.27 MeV), its range (0.38 cm) and how many times longer the track is (13). No moment-of-wonder control: the
  wonder text alone.
- Chapter 10 (#57, lead acting as physics reviewer 13/12/2026, essential version): engine key `bell` (bell.js on the
  qubit engine; chapter 11 keeps `qubit`); no 3D on this screen. The event is a photon pair of the calcium cascade,
  measured by the engine on the state (|HH⟩ + |VV⟩)/√2: each side passes (+1) or is blocked (−1) at its polarizer.
  Pair i is measured at setting i mod 4, (a, b), (a, b′), (a′, b), (a′, b′) with a = 0°, a′ = 45°, b = 22.5°, b′ =
  67.5°, as Aspect cycled four static orientations. 2048 pairs (`experiment.run.pairs`) at the pace of chapter 3: one
  every 500 ms for the first 10 with a tick (high when the two sides agree, low when they differ), then 10 a second
  for 2 s, then four times faster every second: the last pair at about 11 s, the verdict 700 ms later. Above the chart
  the count row ("1024 pairs") and the estimate ("S = 2.81 ± 0.09", "S: too few pairs yet" before 8 pairs); two 24 px
  cells, Left and Right, lit when the photon of the last pair passed (the two flashes, one per side, decorative); and
  one line from the counts, "Each side alone: left 49.8% pass, right 50.3%" (the coin). Chart: the estimate of S (0 to
  4, `run.rangeS`, the positive half of its algebraic range −4 to 4: an estimate of the first rounds below 0 is
  clipped at the edge of the chart, the row above it gives the number) against the pairs measured on a log scale, 8 to
  2048, ticks at 8, 32, 128, 512, 2048. The wall S = 2 is a thick line across the chart with its legend ("Thick line:
  the wall, the limit 2 of every local theory"). The running estimate (the engine's `chshEstimate`, standard error per
  setting) is a line through every complete round of four from 8 pairs (the engine needs two per setting); at 64, 128,
  256, 512, 1024 and 2048 pairs (`run.checkpoints`) a point with its error bar stays, the bars shrinking as 1/√N (0.35
  at 64, 0.06 at 2048; on 20 000 seeds every bar stays inside 0 to 4). At the first checkpoint whose estimate minus
  its error is above the wall, the wall shows a thin crack at that x (section 5, detail 18; 86 % of seeds at 64 pairs,
  all by 512). The chosen hypothesis is a flat line: local at 2 (the bound every local theory stays under, not a
  predicted value), quantum at the engine's 2√2; the legend names them ("Limit of every local theory", "Quantum
  mechanics"). The ghost is the other card's line, or the prediction mark as a dashed horizontal line. `aria-live` at
  the first pair ("Pairs: left polarizer at 0° and 45°, right at 22.5° and 67.5°"), at the crack and at the end ("2048
  pairs: S = 2.81 ± 0.06"), never per pair. Judge on the final estimate, `run.sigmas` = 5: local holds when S − 5 ×
  error ≤ 2, quantum when |S − 2√2| ≤ 5 × error; on 20 000 seeds quantum always holds (worst 4.4 error bars) and local
  never (at 4 error bars quantum failed once). Gap text: the final estimate and how many error bars it lies above the
  wall (local) or from 2√2 (quantum). The moment of wonder is text only: each side alone is a coin, the comparison
  passes the wall.
- Chapter 11 (#58, lead acting as physics reviewer 13/12/2026, essential version): engine key `interferometer`
  (interferometer.js on the state vector); no 3D on this screen. Two experiments, said as two: the heralded single
  photon is Grangier, Roger and Aspect's (1986), the plate in one arm is the marker of Schwindt, Kwiat and Englert
  (1999). The event is one photon through the Mach-Zehnder with the plate at 45° (`experiment.phiDeg`): the engine's
  `detectPhotons` fires detector 1 or detector 2, never both and never none, with P(D1) = (1 + cos φ cos Δφ)/2. The
  path difference is scanned in 48 steps of 1/24 of a wavelength (two whole periods, `experiment.run`), 40 photons a
  step: 1920 photons, photon i at step ⌊i/40⌋, drawing from event i of the physics stream (Grangier, Roger and Aspect
  scanned 256 steps of λ/50). Pace of chapter 3: one every 500 ms for the first 10 with a tick (high for detector 1,
  low for detector 2), then 10 a second for 2 s, then four times faster every second: the last photon at about 11 s,
  the verdict 700 ms later. Above the chart the count row ("640 photons") and two cells, "Detector 1: 412" and
  "Detector 2: 228", each with a 24 px square lit when the last photon fired that detector (decorative). Chart: clicks
  per step (0 to 40) against the path difference in wavelengths (0 to 2, ticks every 0.5); detector 1 as a solid line
  and detector 2 as a dashed line through the counts of the steps reached so far, the step in progress included, so
  the two traces sweep left to right in opposition; under the chart one legend item per detector with its line. The
  chosen hypothesis is drawn as its two expected curves, 20 (1 ± V cos 2πx), with V = 1 (Einstein) or the engine's
  |cos 45°| (Wootters and Zurek); the ghost is the other card's two curves, or the two curves of the prediction mark's
  V, dashed. `aria-live` at the first photon ("Photons one at a time; plate at 45 degrees in one arm") and at the end
  ("1920 photons: visibility 0.71 ± 0.03"), never per photon. The visibility is read from the counts by least
  squares on the known phase, V = Σ (n1 − n2) cos Δφ / Σ n cos² Δφ, with its standard error √(Σ n cos² Δφ (1 − V²
  cos² Δφ)) / Σ n cos² Δφ (0.025). Judge, `run.sigmas` = 5: a card holds when its V lies within 5 errors of the
  visibility from the counts; on 20 000 seeds Wootters and Zurek always hold (worst 4.0 errors) and Einstein never
  (best 8.7). After the verdict, under the chart, "Visibility from the counts: 0.71 ± 0.03". Gap text: the
  visibility and how many errors it lies below 1 (Einstein) or from |cos 45°| (Wootters and Zurek).
- Chapter 11, moment of wonder (#58): when Wootters and Zurek hold, after the wonder text and its "Tell me more",
  electrons: "Now electrons, one at a time, through a biprism." and five 48 px buttons with the electron counts of
  Tonomura's fig. 5 (1989), 10, 100, 3000, 20 000 and 70 000 (`experiment.biprism.frames`; `aria-pressed`, 10 at
  first; rows wrap). Below, the screen seen face on (320 × 180), five fringe periods across
  (`experiment.biprism.fringesShown`: "approximately 70 000, i.e., 14 000 electrons per fringe", p. 120); each
  electron is a dot at x from the waves engine's `biprismHit` (the period as unit, ideal visibility 1, Tonomura's
  eq. 4) and at y uniform along the wire from the effects stream; one seed, so a larger count keeps the dots of a
  smaller one. Redrawn at once on a tap, no animation, all the dots in one path. Under it: "Each dot is one electron.
  Counts as in Tonomura's 1989 figure." One polite live line: "3000 electrons on the screen".
- Outcome:
  - **does not hold**: the hypothesis card gets the "does not hold" stamp with the gap visible, and a hint
    arrives; back to the hypotheses (the stamped card stays), with the bench still mounted. In chapter 1, where
    the drawer holds only right instruments, the aid ladder runs on the hypotheses screen: after one useless
    outcome a line says where to look, after two **Ask Rubens**, after three **Show me** puts the measurements
    over every card's thumbnail (#32);
  - **holds**: a moment of silence (half a second without sound), then the chapter's moment of wonder and the move
    to "explore".
- Where it bores: waiting for counts. Avoided by automatic acceleration and the held touch; the statistics build
  in 20-30 s, not minutes.
- Where it blocks: not understanding why it does not hold. The gap is shown as the difference between two curves
  with a label in words ("many more arrive than Thomson predicts, which here says practically zero"); the number
  comes from the engine, never invented: for Rutherford beyond 90° the ratio to Thomson is astronomical.

### Stage 3: explore and find out how it went (2-4 min)

**Screen 6. Explore in 3D** (60-180 s, one finger to rotate the object, large sliders at the bottom). It stays in
the Plate style, dark in both themes (#361, #364).
- The chapter's object fills the top two thirds; at the bottom 2-3 sliders (never more than three visible at once).
- Against aimless wandering: **three short optional challenges** in a strip above the sliders ("Find an orbital
  with two nodes", "Make the two detectors' counts flat", "Get S above 2.7"). Each is recognised by itself when the
  player gets there.
- Button: **How it went**, always visible; challenges do not block it.
- Chapter 1 (#33, physics reviewer and designer 11/12/2026): an **ideal** black body. A smooth dark-grey cylindrical furnace (radius 0.7,
  length 2.0, stylised: Lummer and Kurlbaum's 1901 PTR heater was ten times longer than wide) seen at yaw 18° and pitch 10°, lit from the
  left so its side reads on both themes; its hole is a flat uniform disc in the colour of the temperature (Charity table, chromaticity
  only), drawn without lighting or tone mapping: colour, not brightness. No glow, no light from the hole, no flicker,
  no drawn waves, no gestures in the first slice; a frame is drawn only when the temperature changes. Inside the box,
  top left: "Ideal black body at T K" and "Colour, not brightness". Below the box a 44 px strip with the open challenge
  ("Challenge 1 of 3: ..."; on success "Done: ..." with a green border until the next change), then the − slider +
  row with 48 px buttons. Spectrum graph, the note on the calculated colour and Rubens and Kurlbaum's limit (1747 K),
  the explanation and the challenge list stay below the fold. Without WebGL the box holds a CSS disc in the colour.
- Steps and units per depth (#236): slider and − + step by 100 K for the explorer, 50 K for the enthusiast and 10 K
  for the researcher (`explore.steps` of the chapter file; every step starts on the grid, lights every mark and
  reaches every challenge). The explorer keeps "Ideal black body at T K", its words being the marks; enthusiast and
  researcher read "Ideal black body at T K (T °C)", the °C of the prediction axis. A change of depth snaps the
  temperature to the new step.
- Marks (#240, physics reviewer and designer): above the slider track, a decorative row (aria-hidden, 18 px) of three
  18 px SVG icons in `--text-2` with a 2×7 px tick: candle flame 1900 K and incandescent bulb 2800 K (colour temperatures, approximate), Sun's surface 5772 K (effective temperature)
  (values, sources and grades in `explore.marks` of the chapter file). Not targets: the slider and − + stay the only
  controls. Within 50 K of a mark, icon and tick turn `--accent`. The Sun mark appears only after the «sun» challenge,
  so it does not give the answer away. The slider's `aria-label` is "Temperature"; its `aria-valuetext` is the value
  text, plus "Reference: <mark>" near a mark. The colour note below the fold adds that the references are approximate:
  none of these sources is a black body.

- Chapter 2 (#42, designer and physics reviewer 12/12/2026, essential version): the box (`clamp(160px, 100svh −
  488px, 360px)`) holds the bench's tube and lithium disc with a flat beam in the light's colour, drawn on demand;
  ultraviolet has no colour and says so in words ("Ultraviolet: invisible light"). Below: the challenge strip, a
  "Metal" group with two 48 px buttons Lithium and Sodium (`aria-pressed`), then − slider + in THz (400-1200, step
  10, value text "600 THz, 500 nm"), and Millikan's line right under it: the line of the chosen metal from ν0 up, the
  other metal's line faded once seen, a moving point on the current frequency. Points come from the engine, never
  called measurements. Challenges: `threshold` done with lithium and the slider within one step of ν0 (597 THz);
  `sameSlope` done once both metals have been chosen. Cut for later: electrons drawn in 3D or 2D, view gestures in
  explore, intensity and stopping-voltage sliders, wavefront thumbnail on the wave card.
- Chapter 3 (#43, lead 13/12/2026, essential version): the box holds a 2D top view of the 1913 apparatus (source,
  foil, the screen and microscope at the chosen angle on its circle), redrawn only on a change. Below: the challenge
  strip, a "Metal" group of six 48 px buttons in rows of three (gold, platinum, tin, silver, copper, aluminium; Z
  from the data, as many atoms per square centimetre as the gold foil), − slider + for the alpha energy (2.5-7.7
  MeV, step 0.1) and − slider + for the screen angle over the 1913 angles. One line from the engine: flashes per
  unit of screen as a multiple of those of gold at 15° with 7.7 MeV alphas (Rutherford per solid angle: Z², 1/E²,
  cosec⁴(φ/2)). Challenges: `beyondAngle` done with the screen beyond 90°; `countRatio` done when the flashes at
  the chosen metal and angle are at least four times those at the start energy (3.8 MeV and below); `angleRatio`
  done when the flashes are below a thousandth of those at 15° with the same metal and energy (from 105°). Cut for
  later: the 3D view with the microscope turning around the foil, the angle-law chart and the 1913 Table II points
  in explore.

- Chapter 4 (#44, lead 13/12/2026, essential version): 2D, no 3D scene. The box holds the level ladder of the
  current jump (the drawing of the moment of wonder) and a colour square of the line, or "Ultraviolet: invisible
  light" / "Infrared: invisible light". Below: the challenge strip; an "Arrival level" group of three 48 px buttons
  (to the first, second, third level, `aria-pressed`, start: second); − slider + for the starting level (arrival + 1
  to 40, step 1, start 3); the readout "From 5 to 2: 434.2 nm, 2.86 eV" from the engine (vacuum). Below the fold:
  the explanation, Franck and Hertz 1914 as text with its source (no simulation), the challenge list. Challenges:
  `visibleLines` done once the four visible Balmer lines (n = 3-6, inside the 400-700 nm of
  `data/physics/light.json`) have all been shown; `balmerBelowVisible` with a Balmer line below 400 nm (from n = 7);
  `nearSeriesLimit` with a Balmer line within 5 nm of the engine's limit 364.71 nm (from n = 18). Cut for later: a 3D
  atom, a spectrum strip per series, line intensities.

- Chapter 5 (#48, lead acting as physics reviewer 13/12/2026, essential version): 2D, a present-day experiment
  (`view: today`). The box holds a schematic of magnets in a row, left to right: the oven, then each magnet as a box
  with its axis drawn (vertical or horizontal) and its two output beams labelled with the engine's percentages; the
  up (or right) beam goes on, the other ends on a stop. Under the box: "Only the up or right beam goes on to the next
  magnet." Below: the readout of the last magnet ("Last magnet, horizontal: 50% right, 50% left"), the challenge
  strip, an "Add a magnet" group of two 48 px buttons (Vertical magnet, Horizontal magnet) and a 48 px "Remove last
  magnet" button; from one magnet (the vertical one of 1922, the start) to three, with the buttons `aria-disabled`
  at the limits. The first magnet receives the unpolarised beam, half and half as an equal mixture of up and down on
  the engine; each next magnet receives the up (or right) state of the one before and splits it on the qubit engine
  (P = cos²(Δ/2), Δ the angle between the two axes: 1 or 1/2 here). Challenges of type `sequence` are done when the
  row equals their magnets: z-z (all up), z-x (half), z-x-z (half down again). Cut for later: a 3D view, the tilted
  magnet at researcher depth (P = cos²(θ/2)), atoms one at a time in explore.
- Chapter 6 (#49, lead 13/12/2026, essential version): 2D, no 3D scene. The box holds the spectrum chart (69-77 pm):
  the engine's two lines at the chosen angle and target, each of σ 0.3 pm, heights the weights, on the background,
  no noise, redrawn only on a change; the box is as tall as the chart. Under the box one row: a small top-view dial (decorative: the beam from the
  left, the block, the dashed half circle, ticks at 45°, 90°, 135°, the detector arm at the angle) and the readout
  from the engine, "90°: shift 2.43 pm, scattered line at 73.23 pm". Below: the challenge strip; a "Target" group of
  five 48 px buttons in rows of three, one per row with large text (graphite, aluminium, copper, silver, lead; Z from the data; `aria-pressed`;
  start graphite); − slider + for the detector angle, 0-180°, step 15, start 45 (at 90° a challenge would be done before any
  move). Below the fold: the explanation and
  the challenge list. Challenges: `shiftEqualsComptonWavelength` done when the engine's shift equals its Compton
  wavelength (90°); `shiftRatio` when the shift is twice the shift at 90° (180°); `unshiftedDominates` when, at 90°,
  the unshifted weight is above one half (copper 0.67, silver 0.82, lead 0.92; graphite 0.12, aluminium 0.33). The
  target changes only the weight of the unshifted line, never where the shifted one falls. Cut for later: the bench
  spectrometer turning in 3D, the broadening of the shifted line, the cloud chamber of Compton and Simon.
- Chapter 7 (#50, lead acting as physics reviewer 13/12/2026, essential version): 2D, a present-day thought
  experiment (de Broglie's "small opening" of 1923, Kennard's Gaussian of 1927). The box holds the screen 10 cm
  behind a Gaussian slit (`explore.screenCm`), seen face on: x the position on the screen in mm, −20 to 20
  (`explore.screenHalfWidthMm`), no y axis. 300 electrons (`explore.electrons`) as dots: the position of each from
  the engine's `gaussianSlitHit` with σθ = λ/(4πσx) (fixed seed `explore.seed`, so the same electrons spread or close up as the
  sliders move; one missing the screen is not drawn), the height a drawing from the effects stream. Redrawn at once
  on a change, no animation, zero frames when still. Under the box: "Each dot is one electron; the height is only
  for drawing." Then the readout from the engine, "Wavelength 1.67 Å, spread 0.76°" (λ two decimals, σθ in degrees
  two decimals); the challenge strip; two labelled − slider + rows, the voltage 20-300 V in steps of 2 (start 54)
  and the slit σx 0.2-5 nm in steps of 0.1 (start 1); below the fold the explanation and the challenge list. Below
  0.2 nm the slit would be smaller than an atom: the slider stops there. Challenges: `spreadRatio` done when the
  spread divided by the spread at the same voltage with the start slit is within `tolerance` of `ratio` (the slit
  halved: 0.5 nm); `spreadTarget` when σθ is within `tolerance` degrees of `spreadDeg` (at 54 V, 0.8 nm gives
  0.95°); `voltageRatio` when the voltage is `ratio` times the start voltage with the start slit (216 V: λ and the
  spread halve). None is done at the start. Cut for later: a 3D view, electrons arriving one at a time, the
  sharp-edged slit as a comparison at researcher depth (first minimum sin θ = λ/a), σx·σp in numbers.
- Chapter 8 (#53, lead 13/12/2026, essential version): 3D. The box holds the cloud of the chosen real orbital (n up
  to 4, l and m clamped as in the lab), sampled from |ψ|² in the lab's worker on the seeded physics stream: 150 000
  points for n = 1, rising linearly to 400 000 for n = 4 (`experiment.points`), appended in batches of 10 000 so the
  cloud builds up while the worker samples. Each point is a measurement on a different atom, coloured by the computed
  sign of ψ (the colour note says it is not measured), never joined by a line. Start 1s. Under the box a row of three
  48 px buttons: turn left ⟲, Slice (`aria-pressed`), turn right ⟳ (30° about the vertical of the screen, instant).
  Slice keeps only the points within 0.05 n² Bohr radii of the plane through the nucleus that faces the screen (two
  clipping planes, so the slice follows a turn): in the whole cloud the points in front and behind hide the nodal
  spheres (the projected density of 2s only dips from 0.77 to 0.61 at the node), in the slice the density at 2a is
  zero. Then the readout from the engine, "2s: one empty shell, at 106 pm" (radial nodes × the reduced-mass length
  unit, no decimals, Intl list), the count of measurements growing while the worker samples, and with the slice on
  "Slice through the nucleus: points within 11 pm of the plane". Then the challenge strip and three rows Level (n),
  Shape (l), Orientation (m) with − value + (48 px, `aria-disabled` at the limits). Below the fold: the explanation
  and the colour note, each with its "Tell me more", and the challenge list. Challenges: `orbital` done at 2s,
  `radialNodes` with two radial nodes (3s, 4p), `minL` with l of 1 or more. A tap answers within 100 ms while the
  worker samples. Leaving explore stops the worker and frees the cloud. Without WebGL the box says the device cannot
  draw the cloud; controls, readout and challenges still work. Cut for later: the 1s/2s switch at the moment of
  wonder, turning by drag, pitch, a radial histogram in explore.

- Chapter 9 (#54, lead acting as physics reviewer 13/12/2026, essential version): 2D, today's view. The same drawing
  of the chamber, without the plate; a positron or a proton (two toggle buttons) enters at the bottom centre going
  up and turns left in the field into the screen. The track is a circle of radius r = p/eB from the cloud-chamber
  engine with the relativistic momentum; it ends at the glass or, for a proton, after its range in air (range-air
  engine; above 5 MeV, outside the table, the range exceeds 34 cm, longer than any path in the chamber). Two
  labelled − slider + rows: the field 1000-20 000 G in steps of 500 (start 15 000) and the momentum 15-100 MeV/c in
  steps of 0.5 (start 22.5, the photograph's upper half; from 15 MeV/c a proton has 0.12 MeV, inside the table).
  Readout "Radius 5.0 cm, kinetic energy 21.99 MeV", then "The proton stops after 0.38 cm of air." or "The track
  leaves the chamber." Challenges (texts quote their parameters): `radius` done when the field equals the
  challenge's and the radius is within 0.5 % (`explore.radiusTolerance`) of `radiusCm` (7500 G: 10 cm at 22.5 MeV/c;
  2000 G: 105 cm at 63 MeV/c); `match` done for a proton at the challenge's field with the radius within 0.5 % of
  `radiusCm` (14 cm at 15 000 G: 63 MeV/c, 2.11 MeV against the positron's 62.4). The momentum step of 0.5 MeV/c
  moves the radius by at least 0.8 %, so exactly one setting meets each challenge. None is done at the start. Cut for
  later: the lead plate and the loss in it, a 3D chamber, the non-relativistic radius at researcher depth.
- Chapter 10 (#57, lead acting as physics reviewer 13/12/2026, essential version): 2D, today's ideal values (`view:
  today`; no losses and no sampling: the estimate that settles is the run's). The box holds one drawing: the source in
  the middle and a polarizer on each side, a circle with its two settings drawn through it, the first solid and the
  second, 45° further (`explore.angles.secondDeg`), dashed; under them a gauge of S from −3 to 3 with a wall at −2 and
  one at 2 (|S| ≤ 2 for every local theory; no quantum state passes 2√2) and the value as a dot; a wall passed shows
  the crack of the run. Redrawn at once on a change, zero frames when still. Under the box the settings note, the two
  angles ("Angles: left 0°, right 67.5°"), then three lines from the engine: "Solid lines: same result on both sides
  in 15% of pairs" (cos²(b − a)), "Each side alone: left 50.0% pass, right 50.0%" (`passProbability`, always one half:
  the coin) and "S = 0.00, ideal value without losses" (`chshS` at a, a + 45°, b, b + 45°, which is 2√2 sin(2(b − a) +
  45°)); the challenge strip; two labelled − slider + rows, left polarizer a and right polarizer b, 0-180° in steps of
  7.5° (start 0° and 67.5°: S = 0); below the fold the gauge caption, the explanation and the challenge list.
  Challenges: `correlation` done when the same result comes in every pair at a and b (b = a); `singleSide` when
  exactly one side has left its start angle (both still pass one half); `sBeyond` 2 when |S| > 2 (b − a strictly
  between 0° and 45°, or between 90° and 135°); `sBeyond` 2.8 when |S| > 2.8 (only b − a = 22.5° or 112.5°, |S| =
  2.83; the neighbouring steps give 2.73). None is done at the start. Cut for later: four free settings, a sampled
  estimate in explore, the local (gloves) model's correlation as a comparison, the December 1982 switches.
- Chapter 11 (#58, lead acting as physics reviewer 13/12/2026, essential version): 2D, today's ideal values (no
  sampling: the clicks are the run's). The box holds one drawing: on the left the polarization in the two arms as two
  arrows from one point, arm a upright and arm b turned by the plate's angle φ (the path is not touched); on the
  right the two detectors' probabilities against the path difference, 0 to 2 wavelengths, from the engine's
  `detectorProbability` at the current φ, detector 1 solid and detector 2 dashed, 0 to 1. Redrawn at once on a
  change, zero frames when still. Under the box the arrows note and the two legend items of the run, then "Plate at
  45°" and two lines from the engine: "Visibility 0.71, distinguishability 0.71, V² + D² = 1.00" and "Path guessed
  from the polarization: right 85% of the time at best" (L = (1 + D)/2, the engine's `likelihood`); the challenge
  strip; one labelled − slider + row, the plate angle 0-90° in steps of 1° (`explore.marker`, start 0); below the
  fold the explanation and the challenge list. Challenges on the angle, the engine values checked in the unit tests:
  `half` done within 2° of 60° (V from 0.47 to 0.53); `three-in-four` within 2° of 30° (L from 0.73 to 0.77, V still
  0.87: the surprise of Wootters and Zurek); `dark` at exactly 90° (V = 0). None is done at the start (φ = 0: V = 1,
  D = 0, L = 0.5). Cut for later: a 3D interferometer, clicks sampled in explore, the eraser (a polarizer at 45°
  after the interferometer) as a mechanic at researcher depth.

**Screen 7. How it went** (45-90 s, vertical scroll, tap on anecdotes)
- The true story in cards: who, when, the first page of the article in facsimile, what changed afterwards. The
  player's predictions beside those of the time ("You predicted X; in 19xx those who held hypothesis Y expected
  Z", with source; **every sentence from the chapter data file, none invented**).
- The chapter's anecdotes: those found are notebook pages; those not found are silhouettes that open here with a
  tap. None stays unreachable.
- Chapter 5 (#48): the chapter's `epilogue` (1925: Pauli, Uhlenbeck and Goudsmit; 1927, Fraser) as text with its
  source under the heading "Epilogue", after the open problem and before the next question. Not playable.
- At the bottom: **the problem that remained open**, which is the next chapter's question. The main action of
  the screen follows the next entry of `data/chapters/index.json` (#362, #399):
  - a playable chapter: the main action is **Forward in time** and opens it, as its timeline card does;
  - an entry marked `coming`: "The next chapter is coming soon." under the question, and the main action leads back
    to the timeline (`action.timeline`): a disabled main action would leave the player nothing to tap;
  - no next entry (chapter 11, the last): an end-of-game line (`chapter.end`, three depths), and the main action
    leads back to the timeline.
  - In every case **Play again** is a secondary button on the page, after the question, never the main action
    (#399: players tapped replay by mistake when it was the big bottom button).

## 2. The 3D bench

### Schematic and 3D

- The bench has two views of the same rail and the same instruments: a **2D technical schematic** (white line
  drawing on blue, labels in the typewriter face) and the **3D scene**. A two-button switch, Schematic / 3D, sits
  under the view (owner, 13/12/2026, #364).
- The first time, the bench **opens on the schematic**; after that it opens on the last view the player chose,
  across chapters and reloads.
- Picking, placing, removing and Ready work the same in both views; the instrument in hand is yellow in both.
  The view gestures and buttons below belong to the 3D view only.
- Every schematic is checked by the physics reviewer: it is a drawing of a real apparatus. Final goal: every
  chapter in 2D and 3D.

How a bench wears its schematic (#380, chapter 5; the pattern for #381-#383):

- The bench stage is Laboratory (`bench: 'lab'` in `src/ui/screen-style.js`) in every chapter, with or without a
  schematic. A chapter with no `schematic` in its data keeps 3D only and shows no switch; with no WebGL it shows
  the schematic only, also without the switch.
- **Data.** `schematic` in `data/chapters/chNN.json`: `viewBox` `[x, y, w, h]`, `label` and `scale` (i18n keys:
  the drawing's name for screen readers, the "to scale / not to scale" line), `source`, `grade`, `note` (what was
  read, page and figure, what is to scale), `slots` (one tap box `{ x, y, width, height }` per slot of the rail),
  and `instruments`, one entry per instrument id of the drawer, right or wrong: `parts` (each `{ key, callout:
  [x, y], paths: [d…], band?: [d…] }`, drawn in beam order) and `dimensions` (`{ from, to, y, cm }`, printed with
  `bench.schematicCm`). `paths` are lines; `band` is a hatched region (a beam: where the particles travel, never
  a path). Coordinates are drawing units; lengths along the beam to scale when the article gives them.
- **Texts.** Part names in `i18n/chNN.*.json` under `chNN.schematic.*`, one string for the three depths unless the
  wording must differ; no number outside a placeholder (the guard), so lengths go in `dimensions`.
- **Drawing.** White line (`--text`) on the Lab blue; an empty slot is a dashed `--line` box; a slot that takes
  the instrument in hand has a solid `--mark` box with that instrument drawn in `--mark` inside it. Callout
  numbers on the drawing, the names in an HTML list under it, so text reflows at 320 px / 200 %. The SVG is one
  image with a label; keyboard and screen readers assemble through the rail and the drawer, which stay in both
  views. The drawing never shows the result the chapter asks the player to predict.
- **Legend and screen readers** (#442, #463; the lead's decisions, reversible by the owner). Under the scale note,
  at enthusiast and researcher depth only, one short line cites the drawing's `source` from the chapter's data
  (`bench.schematicSource`); the explorer does not see it. The lengths printed on the drawing are also in the
  image's accessible description (`bench.schematicLengths`), so a screen reader hears them. A callout number keeps
  at least 11 drawing units (its radius 9 plus 2) from every slot edge, as from every circle
  (`tests/unit/schematic-geometry.test.js`).
- **Chapter 10** (#463, the lead acting as physics reviewer). The source is in the middle and the two sides are on
  opposite sides of it, each a polarizing cube with its two photomultipliers; the coincidence counter is above,
  joined to the four tubes by wires. One tap row per instrument (source below, cubes in the middle, tubes above)
  makes the two beams a V; the scale note says that in the lab they run on one line. No line joins the two sides,
  no light leaves a cube.
- **Same bench.** A tap on a slot box calls the same `tapSlot` as the rail and the 3D; the bench state and the saved
  bench do not depend on the view. While the schematic is shown the canvas is back in `#app` and draws no frame.
- **Switch.** Two buttons, Schematic and 3D (`aria-pressed`, 44 px), under the view; the choice is
  `settings.benchView` (`null` until the first choice, read as schematic).
- **3D colours** (#384). The 3D bench wears the same Laboratory tokens as the schematic, read from `.bench-stage`
  and applied again when the colour scheme changes, without a reload. Every bench part has a role, never a colour:
  `body` (`--text`, the light drawing of an instrument), `metal` (`--text-2`, frames, stands, magnets, cases),
  `detail` (`--shade`, holes, slits, film), `table` (`--grid`, the rail plate); an empty place shows its instrument
  in `--line`, a place that takes the instrument in hand in `--mark`. The roles and tokens are in
  `src/render/bench-palette.js`; `tests/unit/bench-roles.test.js` fails on a colour literal in a bench file. The two
  existing lights stay, white, in `benchLights()`: no new light, no shadow, no glow. An instrument is told apart by
  its shape and its name on the rail and in the drawer, never by colour. Explore scenes keep their own colours.

### Choose, place, rotate

- **The bench is a rail with fixed slots**: source, sample or slit, detector, plus a slot for the accessory
  (magnet, lead plate, filter). An instrument snaps to a slot, it is not placed anywhere. True 3D freedom would lead
  to setups the engine cannot compute and to frustration with an imprecise finger.
- **Pick**: tap on the instrument in the drawer. It lifts, a shadow below, a small click. Compatible slots on the
  bench light up.
- **Place**: drag to the slot (it snaps when within 40 px) **or** tap on the lit slot. Tap on a placed instrument:
  it lifts again; dragged off the bench it returns to the drawer.
- **Wrong place**: a tap or a drop on a place that does not fit the instrument in hand leaves it in hand and shows
  one short line with its place ("Its place: Detector.", `bench.itsPlace`), never an error tone (#396); the
  slide-away is #213. The "First tap" line of a place tapped empty-handed goes away as soon as an instrument is
  picked.
- **Rotate an instrument**: only the degrees of freedom that matter. Around the selected instrument a ring with a
  handle appears: one finger drags the handle along the ring. Audible and visible steps on sensible values (every
  15°, or the values of the time: Geiger and Marsden's detector at fixed angles). Alternative: ‹ › buttons under
  the instrument.
- **Look at the bench** (#171, Loki 11/12/2026): the 3D box has `touch-action: pan-y`, so a vertical finger still
  scrolls the page. A horizontal finger past 10 px turns the bench (yaw only, 0.4° per px, finger right = bench
  right, absolute limits −70° to +70°, start −34.4°, no inertia); at 1× the bench is reframed at the current yaw.
  Two fingers zoom from 1× to 2.5× around their midpoint, the view never leaves the frame. Double tap on empty space
  (40-300 ms apart, at most 48 px) or the **Reset view** button (48 px, only when yaw moved ≥ 2° or
  zoom ≥ 1.05) goes back to the start view: 250 ms ease-out, instant with reduced motion. A turn or a second finger
  is never a tap. Without gestures (#211, WCAG 2.5.1 and 2.5.7, Loki 11/12/2026): a group "Bench view" inside the
  box, 48 px buttons 4 px from the edges: turn left ↶ (left, above) and zoom out − (left, bottom), turn right ↷
  (right, above) and zoom in + (right, bottom), Reset view ↺ at the bottom centre (still only when the view changed).
  15° per tap (±70° limits), zoom steps of 0.5 (1× to 2.5×) around the centre, 150 ms ease-out, taps in a row add
  up, instant with reduced motion. At a limit the button is `aria-disabled` (never `disabled`: the focus would
  drop) and ignores the tap. No hold-to-repeat, no arrow keys, no live announcement. Pitch comes later.
- **Parameters** (energy, intensity, temperature, field): sliders in the bottom third, not on the objects. Each
  slider has steps and the value written in real units, adapted to the depth ("stronger" for the explorer, "1.2 T"
  for enthusiast and researcher, consistent with the prediction axis).
- All controls at least 48 CSS px.
- Chapter 2 (#42, designer 12/12/2026): rail left to right in the direction of the light, three places about 104
  px wide: source (mercury lamp with monochromator, x −1.2: a `case` box 0.45×0.36×0.36 and a `metal` box
  0.3×0.24×0.3, black hole disc at y 0.22), sample (lithium shaved in vacuo, x 0: horizontal glass cylinder r 0.18,
  length 0.6 at y 0.22, `crystal` at opacity 0.3 without depth write, a `metal` disc r 0.12 facing the source, two
  legs), detector (collector and electrometer, x 1.1: `case` box 0.4×0.34×0.3, `crystal` dial r 0.1 with a black
  needle, a black wire to the tube). **Ready** only with all three mounted.
- Chapter 3 (#43, lead 13/12/2026): four places. Source: radium C on a small glass tube in a lead block (x −1.2);
  sample: the gold foil on a frame (x 0); detector: the zinc sulphide screen and its microscope on an arm turned 45°
  around the foil; accessory: the evacuated box's charcoal tube in a Dewar flask of liquid air, behind the foil.
  The thick platinum plate and the electroscope are the wrong ones, with their hints. **Ready** with all four.
- Chapter 4 (#44, lead 13/12/2026): the same rail, three places. Source x −1.2: hydrogen discharge tube or
  incandescent lamp; sample x 0: grating or simple lens; detector x 1.1: plate camera. Each instrument has its own
  model, wrong ones too, so the bench shows what was mounted. **Ready** with all three mounted; with a wrong
  instrument (lamp, lens) Ready answers with that instrument's hint of the time in the bench hint line and the bench
  stays: no prediction and no run on an unsuitable setup. Ask and Show me on the bench come later.
- Chapter 5 (#48, lead 13/12/2026): the same rail, three places. Source x −1.2: the silver oven with its slits;
  sample x 0: the knife-edge magnet (a triangular pole over a grooved one) or the flat-pole magnet (two parallel flat
  poles, wrong); detector x 1.1: the glass plate or the zinc sulphide screen (wrong). Each instrument has its own
  model. **Ready** with all three; a wrong instrument answers with its hint of the time and the bench stays.
- Chapter 6 (#49, lead 13/12/2026): the same rail, three places. Source x −1.2: the molybdenum X-ray tube, a glass
  tube with its water-cooled target (or a sodium lamp, wrong); sample x 0: the graphite block on a post; detector: the
  calcite spectrometer with its ionization chamber and two slits on an arm turned 90° from the beam, behind the block
  (or a glass prism on the same arm, wrong). Each instrument has its own model. **Ready** with all three; a wrong
  instrument answers with its hint and the bench stays. On the bench the arm stays at 90°, the angle of the
  prediction: the detector turns at the moment of wonder and in explore. Ask and Show me on the bench come later.
- Chapter 7 (#50, lead 13/12/2026): the same rail, three places; the electrons travel left to right and come back.
  Source x −1.2: the electron gun, a box with the hot filament and a tube pointing at the crystal; sample x 0: the
  nickel single crystal, a small bright block on a holder with its face towards the gun, or the block of ordinary
  nickel (wrong), the same block made of small grains of different greys; detector: the Faraday collector, a small
  double box on an arm pivoting at the crystal and turned back towards the gun, 50° from the incoming beam (the
  electrons it collects come back), or the fluorescent screen (wrong), a green plate on the same arm. Each instrument
  has its own model. **Ready** with all three; a wrong instrument answers with its hint and the bench stays. Ask and
  Show me on the bench come later.
- Chapter 8 (#53, lead 13/12/2026): two places, as chapter 1. Source x −0.9: many hydrogen atoms in a glass cell (a
  horizontal glass cylinder with small spheres inside) or a single atom in a ring trap (wrong); detector x 0.9: a flat
  position detector facing the source (or a camera on a post, wrong). Each instrument has its own model. **Ready**
  with both; a wrong instrument answers with its hint and the bench stays. Ask and Show me on the bench come later.
- Chapter 9 (#54, lead 13/12/2026): four places, built around the vertical chamber as in Pasadena. Detector at
  x 0.2: the cloud chamber, a glass drum with its round face towards the viewer on a stand (or, wrong, a zinc
  sulphide screen or a lone Geiger counter on the same stand); sample: the lead plate across the middle of the drum,
  seen through the glass; accessory: the electromagnet, two copper coils around the drum, one in front and one
  behind, the drum visible through their bore; source at x −1.1: the cosmic rays, a dark sky disc high on a post
  with thin rays slanting down towards the chamber. Places overlap, so a tap goes to the place lit for the picked
  instrument. **Ready** with all four; a wrong detector answers with its hint and the bench stays. Ask and Show me on
  the bench come later.
- Chapter 10 (#57, lead 13/12/2026): the same rail, three places, with the pair's two arms folded side by side along
  it (in the laboratory the two photons leave in opposite directions; the drawing of explore shows that geometry).
  Source x −1.2: the calcium cascade, a vacuum chamber with two small lasers aimed at it, or an incandescent lamp
  (wrong); sample x 0: two polarizing cubes side by side, one per photon, or a single half-silvered mirror (wrong);
  detector x 1.1: two photomultiplier tubes and the coincidence counter between them, or a photographic plate (wrong).
  Each instrument has its own model. **Ready** with all three; a wrong instrument answers with its hint and the bench
  stays. Ask and Show me on the bench come later.
- Chapter 11 (#58, lead 13/12/2026): the same rail, three places. Source x −1.2: the atomic cascade, a vacuum chamber
  with two small lasers aimed at it (the source of chapter 10), or a gas flame behind a smoked-glass screen (wrong);
  sample x 0: the Mach-Zehnder on its base plate, two half-silvered mirrors and two mirrors at the corners of a
  rectangle, with the plate (a small disc on a post) in one arm; detector x 1.1: two photomultiplier tubes side by
  side, one per output (folded along the rail as in chapter 10), or a photographic plate (wrong). Each instrument has
  its own model. **Ready** with all three; a wrong instrument answers with its hint and the bench stays. Ask and Show
  me on the bench come later.

### One event at a time

Common rule: **an event is a point that appears where nature puts it, with a short flash and a short sound**. The
point stays. The overall pattern is born from accumulation. Each point's position comes from the seeded engine,
not from an animation. No effect moves or blurs the point: the datum is sharp.

What "an event" is chapter by chapter, and the moment of wonder. All **[physics]**.

| # | Chapter | An event is | Moment of wonder |
|---|---|---|---|
| 1 | Planck 1900 | A measurement point as Rubens and Kurlbaum took it: **fixed wavelength** (a residual-ray band in the far infrared), **changing temperature**. The player raises the temperature, a new point appears on the intensity-temperature graph. Each point carries its thermopile error bar read on the galvanometer (measurement noise, not photon counting). Residual rays of fluorite (24.0 and 31.6 μm) and rock salt (51.2 μm); from −188 °C to about 1500 °C (ApJ 14, 335). Never "one photon at a time": it would teach that Planck quantized light (it was Einstein, 1905). | The points line up on a straight line rising with temperature, right where Wien's curve flattens and stops growing. In "explore" the whole spectrum, with the cavity going from red to white as the peak slides; the Rayleigh-Jeans curve leaving the screen appears only there, labelled "as we would see it today" (Jeans' form 1905, the name "catastrophe" Ehrenfest 1911). If the spectrum is shown point by point, say it is closer to the measurements of Lummer and Pringsheim, Verh. DPG 1, 23 and 215 (1899) and 2, 163 (1900). |
| 2 | Einstein 1905-1916 | An electron leaving the metal (or not) | Red light at full intensity: no electrons, however long you wait. Then a very faint violet light: electrons come out at once, few and at random instants, with no charging time; the first can arrive at the first instant. Metal with a work function between the red and violet energies: lithium (2.47 eV). Not sodium: Millikan's sodium answers up to 680 nm and gives current with the red line 623.5 nm (Phys. Rev. 7, 380). |
| 3 | Rutherford 1909-1913 | An alpha particle: a thin track, the flash on the zinc sulphide screen | After thousands of almost straight tracks (deflected by a degree or two), one comes back towards the source: with a thin foil the bounce is rarer than one in a thousand, so acceleration is needed. The tracks are a graphic rendering: Geiger and Marsden saw only the flashes on the screen. The camera follows it. The shell-and-tissue-paper sentence comes afterwards, as "Rutherford recalls" (said years later). |
| 4 | Bohr 1913-1914 | A photon reaching the spectroscope plate | The hydrogen spectrum is not a rainbow: in the visible four thin lines accumulate (656, 486, 434, 410 nm), exactly where the formula puts them; the plate records others in the near ultraviolet. Tap on a line: first the **level ladder** E_n = −13.6 eV/n² with the jump that produces it (values still right today, up to fine structure); only then, with a second tap, the circular orbits labelled "Bohr model, 1913". |
| 5 | Stern and Gerlach 1922 | A silver atom landing on the plate | Every atom ends up above or below, never in between. The continuous smear predicted by classical physics does not form: two traces. No "discovery of spin". Non-playable 1925 epilogue: spin (Uhlenbeck and Goudsmit) and exclusion (Pauli) close the open problem. |
| 6 | Compton 1923 | A measurement point as Compton took it: the detector at a fixed scattering angle, the crystal spectrometer on one wavelength, one intensity value. Molybdenum Kα X-rays (70.8 pm), graphite target, calcite crystal spectrometer selecting a wavelength at each reflection angle (Phys. Rev. 21, 483, fig. 4); ionization-chamber detector (Phys. Rev. 22, 410-411). In the May 1923 article the X-ray spectrum is measured only at 90° (70.8 → 73.0 pm; theory 73.2): 45°, 90° and 135° are in the November 1923 article, Phys. Rev. 22, 409 | The scattered X-ray peak is not where the incoming one was: it has shifted. The player rotates the detector and the shift grows with the angle, Δλ = (h/mc)(1 − cos θ), h/mc = 2.43 pm: 0.71 pm at 45°, 2.43 at 90°, 4.14 at 135°; change the target and the shifted peak stays put, while the weight of the unshifted line changes, higher for heavy targets. The shifted peak is also broader, and grows relative to the other towards large angles (Phys. Rev. 22, 409). The unshifted line in one sentence: "Some rays bounce off electrons tightly bound to their atom: then the whole atom recoils, tens of thousands of times heavier than an electron, and the shift becomes too small to see." That is today's explanation; Compton's 1923 explanation is to be read on the original. |
| 7 | de Broglie, Davisson and Germer 1924-1927 | A reading of the collector current at one angle, as Davisson and Germer took it (a beam of very many electrons) | Reading after reading the collector sweeps from 20° to 90° and a peak rises near 50° at 54 V, as for a wave. Then the voltage changes and the peak moves: 45° at 64 V, near 58° at 44 V; far from 54 V it weakens, because the crystal diffracts in three dimensions and not like a flat grating (Phys. Rev. 30, 717 and 729). At the moment of wonder the player moves the voltage. In "explore": the single slit; narrowing it, the pattern widens as a property of the state: first minimum at sin θ = λ/a. The link with σx·σp ≥ ħ/2 (Kennard 1927) holds as an idea, but for a sharp-edged slit the pattern's σp is infinite: if the product is shown in numbers at researcher depth, the slit must be Gaussian. No microscope, no "measurement that disturbs": Heisenberg's microscope appears only in "how it went", as his reasoning criticised by Bohr. |
| 8 | Schrödinger and Born 1926 | A position measurement on a different atom | The orbital cloud builds point by point. Switching to 2s an empty shell appears inside the cloud: a small cloud near the nucleus, then a spherical surface at 106 pm (2 Bohr radii) where the points thin out and vanish, then the outer cloud (seen in a slice through the nucleus: in the whole cloud the points in front and behind hide it). Not a hollow ball: the centre is full. Point-by-point position measurement is a modern experiment, not one of 1926: say so. |
| 9 | Anderson 1932 | A track in the cloud chamber | A track curving the "wrong" way and curving more after the lead plate: it goes that way and has positive charge; a proton with that curvature would stop in less than half a centimetre (0.38 cm from the NIST PSTAR table), the visible track goes on for 5 cm. In 1933 Anderson could say: mass less than twenty times the electron's; "equal" is today's knowledge. Dirac enters as a hypothesis in play from 1931, with his 1930 mistake (protons). |
| 10 | EPR, Bell, Clauser, Aspect, 2015 | A photon pair: two flashes, one per side | Each side alone looks like a coin toss, always. The estimate of S instead, with its error bar, first swings widely and then settles above the line 2, the wall of every local hidden-variable theory, near 2.83 (2√2) in the ideal case. S does not "grow" with counts: it is an average that stabilises; real experiments stay below 2.83. Looking at one side only, nothing strange is seen: no message passes (no-signaling). |
| 11 | One quantum at a time 1909-1989 | Light (Grangier, Roger, Aspect): a photon firing **one of the two detectors** of the Mach-Zehnder; no fringe screen, qubit engine. Electrons (Bologna, Tonomura): a point on the screen after the biprism, waves engine. | Photons one at a time, each in one detector only; changing the phase, the two detectors' counts oscillate. The player turns the **path marker** slider: a plate rotating the polarization in one arm only by an angle φ. The path is not touched. The oscillation shrinks continuously: V = \|cos φ\|, D = \|sin φ\| (V² + D² = 1); at 45° reduced to 0.71, at 90° gone. The sentence: "the which-path information is now written in the photon itself". No eyes, characters, sounds or "hit" graphics. For electrons, fringes forming point by point on the screen. |

Physics risks applied above:
- Chapter 11: the marker is a continuous polarization slider, not a switch and not an observer. Quantum eraser
  (polarizer at 45° before the detectors) only at researcher depth, with the rule: the total stays without
  oscillation, which returns only in subsets selected afterwards. Never "erasing the past".
- Chapter 8: every point is a measurement on a different atom, never "the electron moving". No trail between one
  point and the next.
- Chapter 4: levels first, then orbits as the 1913 model; chapter 8 corrects them.
- Chapter 1: the event is a measurement point, not a photon.
- Still to read on the original: Davisson and Germer, the peak's trend with voltage.

## 3. Anecdotes, rewards, reasons to come back

### Anecdotes without interrupting

- **Never during reasoning.** No anecdotes on screens 4 and 5 (prediction and nature's answer), nor over the
  hypothesis cards. Curious anecdotes placed early in an explanation hurt recall and understanding; placed at the
  end they do not (seductive details).
- **Where they are**: in the introduction if about the person (a tappable detail in the image); on the bench if
  about the instrument (then they are relevant: how the zinc sulphide screen worked in the dark); in "how it went"
  all the others.
- **How they show**: a small notebook-page icon, top right of the scene, appearing with a light rustle and
  staying. No window covering the game. Tap: the page rises from the bottom to half height, closes with a swipe
  down or the button. Ignored, it goes into the notebook by itself.
- **Fact rules**: source at the bottom of the page; what is known only from the protagonist's account starts with
  "Stern recalls...". The legends in [chapters.md](chapters.md#legends-not-to-use) stay out, or enter as declared
  legends ("It is often said that... In fact...").

### Characters

- The historical people of each chapter talk to the player, who is their **collaborator**: they explain their
  reasons, ask questions, suggest. The model is the existing "Ask" help on the bench (Geiger in chapter 3). The
  player's role is written chapter by chapter.
- **Poetic licence** on tone (jokes, character, encouragement), never on facts: no wrong physics, no discovery
  credited to someone else, no forbidden metaphor.
- **Two registers**, never mixed: a balloon with a **dashed border** is a reconstructed line; a box with a
  **solid border** holds real words, with source and year (a recollection says so: "Rutherford recalls it in
  1936"). A one-line legend says what the borders mean.
- Lines live in `i18n/`, Italian and English, three depths, each marked reconstructed or quoted with its source.
- To confirm in front of the chapter 3 prototype (hypotheses screen): portraits as a **sober ink sketch**, and
  **one exchange per screen** (a line, the player's answer, the reply). Whether to extend to every chapter is
  decided after the prototype.
- Prototype (#370): chapter 3 hypotheses, Geiger asks how to count the rare flashes at large angles, with
  Rutherford's 1936 recollection in the solid box, placed after the hypothesis cards so the cards stay on the
  first screen at 360 px. The owner's decision on portrait detail and exchange length is
  recorded here after the screenshots.

### Rewards

No points, coins, stars or lives announced in advance: expected rewards tied to the task reduce the will to do the
thing for itself. The drive comes from autonomy, competence and relatedness. Instead:

- **The notebook**: collected anecdotes, ordered by person. It is content, not a counter.
- **The library** (deferred): each finished chapter adds to the shelf the first page of the original article.
- **The prediction log** (deferred as a screen; predictions are already saved): what you predicted, what the time
  predicted, what happened. Unexpected, informative acknowledgements in one sentence: "You predicted the bounce
  before seeing it: Geiger and Marsden had not". Never announced in advance.
- **Hypotheses discarded by your own hands**: the stamped card stays in the chapter.
- **The end of the game** (#393): when the chapter being finished is the last unfinished one, the main button of
  "How it went" reads **Your journey** instead of going forward, and opens the end screen; once earned, "How it went"
  keeps its usual action and the home is the way back. It is a Story page: the
  years from the first chapter to the last, one ink stamp ("Every chapter played", the shared stamp of
  `src/ui/stamp.js` in the accent ink, without the fall under reduced motion), one recognition sentence, two totals
  and, chapter by chapter, the year, the title, the prediction and the hypotheses that did not hold, then one
  closing line on what is still open (the measurement problem, gravity). It shows only what the save holds
  (`src/state/journey.js`, pure): a prediction among choices counts as matched when its hypothesis is the one that
  held, a number is shown as it was marked, without a verdict (the measurement is not saved), "I don't know" is
  said as such; a chapter being played again shows its current play. No score, no ranking, no time. Every chapter
  finished is the only condition, and "Play again" keeps a chapter finished, so the screen is never lost; the home
  shows a **Your journey** button under its header from then on. Opening it writes nothing.

### Reasons to come back

- **The open problem.** Every "how it went" ends with what still did not fit, historically true. After Bohr: line
  intensities and many-electron atoms (helium) the model does not explain; the ground-state angular momentum ħ,
  which is zero (chapter 8), is a problem seen from today. After Stern and Gerlach: why the central beam allowed by
  Bohr and Sommerfeld is missing (m = 0 excluded by hand), and the anomalous Zeeman effect; answered by spin,
  1925 epilogue, read on silver only from 1927.
- **Replay at another depth**: the chapter changes texts, hints and precision of the prediction.
- **The open "explore" challenges**, visible on the chapter card in the timeline.
- Excluded, because they are dark patterns: streaks, countdowns, notifications, expiring content, leaderboards,
  invite-friends-to-unlock, recharging energy.

## 4. The three depths in the UI

- **Chosen at the start, by example rather than by label.** On first opening, three large cards, each with the
  same sentence in the three versions:
  - Explorer: "The hydrogen atom emits only certain precise colours."
  - Enthusiast: "Hydrogen emits four visible lines, at 656, 486, 434 and 410 nanometres."
  - Researcher: "1/λ = R(1/2² − 1/n²), n = 3, 4, 5, 6."
  You pick the one you understand gladly. Below, small: "You can change it whenever you like".
- **Change at any time**: top left, a fixed label with the depth's name. Tap: a panel from the bottom with the
  three choices. The change applies at once, the position in the chapter stays.
- **More on one point**: on **every paragraph** a "Tell me more" tap shows that paragraph at the next depth,
  without changing the general choice. At researcher depth the tap opens the paragraph's source.
- **Formulas** (owner, 13/12/2026): never for the explorer; for the enthusiast only on request, inside "Tell me
  more"; always visible for the researcher. Each chapter adds one formula card to the notebook: the formula as its
  author wrote it, its symbols, the experiment that tested it, the source; the explorer's card says the
  idea in words, without the formula.
- **For the expert**: quantitative predictions, a way to skip the story (Screen 1, #391), historical data beside
  the engine's (#364, #392).
- **What changes besides text**: the form of the prediction (three drawings for the explorer, a mark on an axis
  with units for enthusiast and researcher) and the units of the sliders. The loop stays the same.

## 5. Concrete details

Each tied to a point. Sounds synthesised with Web Audio, very short, never necessary. With reduced motion the
listed variants apply.

1. **Timeline**: the chapter to play breathes once when the home opens (scale 1.00-1.03 over 3 s, then still: an
   endless loop that starts by itself breaks WCAG 2.2.2). Reduced motion: fixed lit border. Only with two chapters (#249).
2. **Timeline**: chapters not yet played show their question in grey; when the previous one ends, the question
   colours with a wave from the top.
3. **Introduction**: the year appears like a date stamp, with a soft thud, once the depth is chosen (#37).
4. **Introduction**: a detail of the image (the pipe, the notebook, the plate) glints every 5 s: it is the first
   anecdote.
5. **Hypotheses** (waiting for James's decision in #26: a column or swipeable cards): if the cards scroll
   sideways, swiping between them has slight friction and a snap when the card centres.
6. **Hypotheses**: the small prediction graph draws itself left to right in 0.6 s when the card comes into view, once per session (#37). Every card has its curve from the first visit, computed by the chapter's engine; the wipe starts when 60 % of the graph is on screen, so a full-page capture taken at once shows the graphs further down with axes only (#395).
7. **Bench**: the picked instrument lifts 2 virtual cm, with a widening shadow; placed, it drops with a minimal
   bounce and a metallic click (wood for wooden instruments).
8. **Bench**: the rotation ring ticks at each step; at 0° and 90° a lower tick.
9. **Bench**: an instrument placed in an incompatible slot slides away by itself with a dull sound, never with an
   error message.
10. **Bench**: when the setup is complete, the source lights up (filament, lamp, radium source with its period
    symbol) and the **Ready** button colours.
11. **Predict**: the locked prediction becomes a pencil drawing on the detector, like a note: the ghost. Chapter 1 (#37): the ghost and the chosen curve draw themselves left to right in 0.6 s before the first point; the pencil look is still open.
12. **Nature answers**: the first 10 events each have a sound, with a pitch depending on position (left low, right
    high); then the sound becomes a rustle growing with the pace, like a Geiger counter.
13. **Nature answers**: the numeric counter turns like a mechanical counter of the time (#37: the new digit rolls in from below).
14. **Does not hold**: the stamp falls on the hypothesis card with a sharp knock; the card keeps the stamp, it does
    not disappear.
15. **Holds**: half a second of total silence, then the moment of wonder. The silence before the discovery is the
    most important detail of the list.
16. **Rutherford**: the particle that comes back leaves a thicker track that stays highlighted for the whole
    chapter.
17. **Stern and Gerlach**: the plate "develops" at the end, like a photographic plate, and the two traces darken.
18. **Bell**: the line S = 2 is a drawn wall; when the counter passes it, the wall shows a thin crack.
19. **Explore**: when a challenge completes by itself, a tick appears on the strip with a two-note tone. No fanfare.
20. **How it went**: the first page of the article arrives with a paper rustle and the journal's name in period
    type.
21. **Notebook**: collected pages turn with the thumb, with a fold shadow.
22. **Resume halfway**: on reopening, one line, "You were at Rutherford's bench", and the bench as it was.
23. **Everywhere**: a tap on a term marked `*term*` (photon, spin, node) opens its definition, one or two short
    sentences, in a card right under the paragraph (#66). Brought forward for the explorer (#364); see "Definitions on
    tap" in section 7.
24. **First opening**: no tutorial. The first chapter is the tutorial: the drawer has only two instruments, both
    right.

## 6. Phone constraints

### Budget

- **Reference**: a mid-range Android 3-4 years old and an iPhone 4-5 years old.
- **Screens**: comfortable from 360 to 430 px wide (Android such as Samsung and Nothing Phone, iPhone), still
  usable at 320 px with text at 200%. No fixed widths, no fixed heights on text, safe areas respected, targets at
  least 44 px (the main button keeps 56 px).
- **Chapter header** (#463, the lead's decision, reversible by the owner). The bar with the step and the depth
  button stays on one row at normal text; at 320 px with text at 200 % it may wrap, with the depth button on the
  next row, so the step is never squeezed into three lines.
- **Touch response**: something visible within 100 ms; input handling within 50 ms.
- **Frames**: 60 per second while dragging or while the experiment happens, about 10 ms of code per frame.
  Acceptable to drop to 30 in "explore" with 100 thousand points, never below.
- **Scene**: at most 50 thousand triangles for the bench, one or two lights without real-time shadows (fake
  shadows under instruments, as a blurred disc), textures at most 1024 px, simple materials. Events are **one
  object with instances or points** (one draw call for thousands of events).
- **Weight**: first interactive screen within 1 s on 4G; each chapter loads its models when opened, at most 1.5 MB.

### Budgets asserted (#60)

Counts from `renderer.info` through `render_game_to_text()`, read after the frame settles, measured at v0.9.0 and
identical on WebKit (iPhone 13) and Chromium (Pixel 7). The table is a record; the suite asserts the caps below
in both browsers. Only the bench and three "explore" views draw in 3D; the other stages and the
"explore" of chapters 3 to 7 and 9 to 11 are DOM and draw nothing.

| Chapter | Bench calls / triangles | Explore calls / triangles | Programs (bench, explore) |
|---|---|---|---|
| 1 | 23 / 460 | 5 / 528 | 2, 2 |
| 2 | 12 / 256 | 3 / 316 | 2, 3 |
| 3 | 13 / 360 | DOM | 1 |
| 4 | 12 / 436 | DOM | 2 |
| 5 | 15 / 300 | DOM | 2 |
| 6 | 16 / 540 | DOM | 2 |
| 7 | 17 / 328 | DOM | 1 |
| 8 | 17 / 1460 | 1 / 0 (points) | 2, 1 |
| 9 | 19 / 2848 | DOM | 2 |
| 10 | 20 / 440 | DOM | 2 |
| 11 | 22 / 604 | DOM | 2 |

- **Triangles**: at most 50 000 per scene, the bench figure above applied to every 3D scene.
- **Draw calls**: at most 24 per scene, the bench cap in the tests since #29, applied to every 3D scene. Events
  and clouds are one object each, so their count does not grow with the number of events.
- **Weight**: the whole gzipped build is at most 1.5 MB (`scripts/weight.mjs`, 1038 kB at v0.9.0); a chapter
  loads a part of it, so each chapter is under the cap too.
- **Memory**: leaving a chapter for the home frees every geometry, texture and program (all three at 0 on the
  home), and reopening it three times gives the same counts each time.
- **Static scene**: once settled, the frame number does not move.

### Battery

- **On-demand drawing**: the 3D redraws only when something changes (touch, animation, incoming events). Static
  scene, zero frames.
- Drawing stops when the page is not visible (app switch, screen off).
- Canvas resolution capped at 2x.
- A single WebGL context for the whole game, reused across screens; screens without 3D pause it. A closed
  chapter's resources are freed (`dispose`).
- Incoming events are capped at 60 drawn per second; when the count reaches hundreds, they are drawn in blocks per
  frame.

### 3D library: three.js vendored in the repository

**three.js, a pinned version, copied into the repository** as an ES module (no CDN: works offline and depends on
no third party), only the core plus the camera controls and raycaster needed.

- Not a custom canvas: the bench needs touching objects in 3D (raycasting), cameras, instances for thousands of
  points, materials and transparency. Redoing them costs more than the library weighs (about 150 KB compressed).
  The prototype's renderer is exactly the one not to reuse: brightness not proportional to |ψ|².
- The classic WebGL2 renderer, not WebGPU.
- MIT licence: compatible with the public repository.

### Off the main thread

In a **Web Worker**, with typed arrays transferred without copy:
- sampling |ψ|² for the clouds (150-400 thousand points);
- generating an experiment's seeded event sequences, all computed before the animation: the drawing "replays"
  them;
- spectra, histograms, curves of the hypotheses of the time.

On the main thread: input, drawing, the 2-qubit engine (a few complex numbers: microseconds).

**Drawing does not go in the worker**: WebGL in OffscreenCanvas on Safari exists only from 17, with reports of
broken cases. Not worth the risk.

### Audio, vibration, accessibility

- Web Audio started at the first tap; on iOS it respects the silent switch, which is right on the bus. No
  information passes only through sound.
- Vibration: Android only, as an extra. On iPhone a web page cannot vibrate.
- Reduced motion: `prefers-reduced-motion` plus a switch in the menu; no camera flights, no shakes, events in
  blocks.
- Scalable text (relative units), contrast 4.5:1 even in sunlight (light backgrounds on reading screens).
- Every outcome also has a text description for screen readers ("312 atoms above, 298 below, none in between").
- Portrait screen. In landscape the game stays portrait in the centre.

## 7. Look: four environments

Owner, 13/12/2026 (#364). Mockups at 390 px on the owner's private canvas; their texts are placeholders, not facts.

| Environment | Where | Style |
|---|---|---|
| Story | home, intro, hypotheses, characters, "How it went" | Notebook: light squared paper, years as ink stamps, speech balloons, pencil notes |
| Laboratory | building the bench | Cyanotype: white drawing on blue, the instrument in hand in yellow; Schematic and 3D views |
| Measurement | "Nature answers", "Explore" | Plate: black ground, sharp dots, digit counter |
| Notebook | notes, anecdotes, formula cards | Ruled page with a red margin on a blue cover, tabs per person, cards with tape |

Same everywhere:

- one typeface for titles and text; a typewriter face for labels, years and sources; handwriting only for notes;
- buttons of one shape and size; ink blue as the accent; the "Holds" / "Does not hold" stamps;
- light and dark themes for Story, Laboratory and Notebook; Measurement is dark in both;
- data dots stay sharp: no glow, no blur, no bloom (detail 17 and the chapter rules above still hold);
- fonts vendored in the repository, no CDN, inside the 1.5 MB budget; with reduced motion stamps and balloons
  appear without movement.

The styles are theme variables (#371), so a screen picks its environment and never a colour.

### Tokens

- **Scope.** A screen root picks its environment with one attribute, `data-style="story|lab|plate|notes"`. The
  attribute sets token overrides on that element, nothing else: the components read the same `var(--x)` in every
  environment, so a button keeps one shape and size everywhere. The attribute goes on a screen root, never on `<html>`, where the later `:root` palette would win. With no attribute a screen keeps today's palette
  (the `:root` values of `css/theme.css`), until #373-#377 switch each screen.
- **Files.** `css/theme.css` holds the global tokens and today's palette in `:root`, light and dark;
  `css/environments.css` holds the four scopes (the 199-line guard keeps them out of `theme.css`).
- **Dark.** `prefers-color-scheme: dark` swaps each scope's values. The game has no theme switch of its own yet.
  Measurement has one set for both themes.
- **Contrast.** Every pair below reaches WCAG AA in each environment and theme (4.5:1 for text, 3:1 for
  `--line` and for the focus ring); `tests/unit/theme-contrast.test.js` reads the CSS and checks them.
- Data colours (spectral lines, ψ sign, temperature colour) stay computed by the engines, never tokens.

Every environment defines, light and dark:

| Token | Role | Pairs checked |
|---|---|---|
| `--bg` | ground of the screen | |
| `--surface` | card, balloon, panel, counter cell (was `--paper`) | |
| `--text` | text and ink drawings (the portrait stroke, was `--ink`) | on `--bg`, `--surface` |
| `--text-2` | secondary text, sources | on `--bg`, `--surface` |
| `--line` | borders that carry meaning, dividers | on `--bg`, `--surface` (3:1) |
| `--accent` | buttons, links, focus ring, the player's curve | on `--bg`, `--surface` |
| `--on-accent` | text on a filled accent button | on `--accent` |
| `--yes`, `--no` | the "Holds" / "Does not hold" stamps | on `--bg`, `--surface` |
| `--grid`, `--grid-v`, `--grid-size` | paper pattern: line colour, vertical line colour (none on ruled paper), step | decorative |
| `--shade` | colour of the hard offset shadow | decorative |

Only some environments add: `--mark` (Laboratory: the instrument in hand, 3:1 on `--bg`), `--cover`, `--tab`,
`--margin`, `--tape` (Notebook: cover, inactive tab with `--text` on it, red margin, tape), `--glass`, `--glass-2`
(Measurement: the chart panel; `--text`, `--text-2`, `--accent` 4.5:1 and `--line` 3:1 on both).

Shared by the four environments (not by today's palette): `--radius: 4px`, `--accent-press: #0a1a3f`,
`--shadow: 2px 3px 0 var(--shade)` for cards, `--shadow-button: 3px 4px 0 var(--shade)` for the main action.
Fonts (#372): the four scopes set `--font` to Newsreader (titles and text) and `--font-mono` to IBM Plex Mono,
declared as `QP Mono` because the OFL reserves the name "Plex" for unmodified files (labels, years, sources); `:root` keeps today's system faces until the screens switch. `--font-hand` (Caveat) is
global and only the notes use it. The files are in `vendor/fonts/` (woff2, subset, OFL), declared in `index.html`
inside `<template id="font-faces">`, appended when the boot indicator leaves (WebKit paints nothing while url()
faces are pending at parse time), with `font-display: swap` so their `./vendor/` paths resolve from the page in both the source tree and the build.
Each face falls back first to a local face sized to its metrics (`size-adjust`, ascent and descent overrides on
Times New Roman / Liberation Serif and Courier New / Liberation Mono), so text does not jump when the file arrives.
The home and the introduction use them from #373 without a preload: the faces are declared when the boot indicator
leaves, the metric-matched fallbacks keep the layout still while the files arrive, and the service worker serves
them from then on.

How a screen wears its environment (#373, the pattern for #374-#377):

- `src/ui/screen-style.js` sets or removes `data-style` on a screen root: the home sets `story` on `#shell-menu`
  and on the fixed `#main-action` while it is shown; the chapter sets it on `#chapter` per stage (`read`, `hypotheses` and `history` are Story).
  A stage gets its environment by an entry in that module, not by a class in its view.
- The root covers the whole viewport, safe areas and the band behind the main button included, so the paper has
  no seam.
- Components read only the tokens: cards use `--surface`, `--radius`, `--shadow` and a `--line` border; the main
  action uses `--shadow-button`. Years and labels use `--font-mono`; a year is an ink stamp (`--accent`, a
  2 px border in `currentColor`, turned a few degrees), the same rule on the timeline and on the introduction.
- State is carried by the border style and a label, never by colour alone: on the timeline the card to play (in
  progress, or the recommended next one, which also breathes once) has a solid `--accent` border and the main shadow, a finished one a solid `--line` border, one not yet played a
  dashed `--line` border, a coming chapter a dotted note. On the hypotheses screen an untested card has a solid
  `--line` border, a tested one a dashed border, the "Does not hold" stamp and its label, at full opacity.
- "Holds" and "Does not hold" are one stamp (`src/ui/stamp.js`); under Story it has the year stamp's shape (2 px
  `currentColor` border, `--radius`), and with reduced motion it appears without the fall. Sources, on cards and in
  "How it went", use `--font-mono`.
- "Nature answers" and the verdict are one measurement (#375, #437): both stages are Plate, so the chart keeps its
  black ground when the stamp arrives. On the plate the stamp reads `--yes` or `--no` on black and its label says
  the state; the comparison line, the gap, the hint and the main action read the same tokens. The way back to a
  refuted card (#397) leaves the verdict for the hypotheses, which are Story. The data marks are identical with the
  plate on and off, at both stages.
- Explore is Plate too (#376): the 3D or 2D box sits on `--glass` with a `--line` border, the label over the box
  and the challenge strip are in the typewriter face, sliders and buttons keep the shared shape and the accent.
  The 3D scene takes its clear colour from the box, so a static scene still draws no new frame. In chapter 8 the
  n / l / m controls sit above the cloud, so the cloud stays in view while the level changes (#361).

Definitions on tap (#66):

- A term is marked `*word*` in an i18n text; `i18n/terms.<lang>.json` holds `term.<id>.word` (the marked forms,
  separated by `|`, as `frequency|frequencies`) and `term.<id>.text` (the definition, at most 40 words, no formula).
  One definition serves every depth until a depth needs its own text. The guard (`scripts/guards/terms.mjs`) fails on
  a mark with no definition, a definition never marked, or a mark in an `action.*` or `term.*` key.
- `src/ui/terms.js` turns the marks into buttons in one place, after the text is in the DOM (a `MutationObserver` on
  the body), so no screen calls anything; inside a button, a link or an SVG the asterisks are only removed.
- The term is a `<button class="term">` inside the sentence: the accent colour and a dotted underline, the line height
  untouched. WCAG 2.5.8 exempts a target inside a sentence. A transparent `::after` widens the touch area to at
  least 44 px and keeps it inside the line box: 44 px tall would spill onto the lines above and below, and a term
  on the next line would steal the tap.
- A tap, Enter or Space opens `src/ui/term-card.js`: one card in the whole page, in the flow right under the
  paragraph (inside it for a list item), so it never covers the fixed action and reflows at 320 px with text at 200 %.
  It reads only tokens (`--surface`, `--text`, `--line`, `--radius`, `--shadow`, the mono face for the word), so it
  wears Story, Laboratory, Plate or Notes. Escape, Close or a press outside closes it and focus returns to the term;
  Escape inside the notebook closes only the card. Nothing is trapped and the card is not in the history: Back
  leaves the stage as always and the card goes with it.

| Token | Story light | Story dark | Lab light | Lab dark | Plate (both) | Notes light | Notes dark |
|---|---|---|---|---|---|---|---|
| `--bg` | #f4eedd | #1a1d22 | #10366b | #0a1f3d | #0b0c0e | #fbf5e1 | #1f2228 |
| `--surface` | #fbf7ea | #23272e | #0c2b57 | #071830 | #1a1c20 | #ffffff | #282c33 |
| `--text` | #1d2530 | #ece6d6 | #eef4ff | #e6eefc | #ece7dc | #1d2530 | #ece6d6 |
| `--text-2` | #414a57 | #b9b3a4 | #c4d6f5 | #b4c8ea | #b9b3a6 | #414a57 | #b9b3a4 |
| `--line` | #918972 | #7e8794 | #7fa0d6 | #6f90c6 | #8f8a7e | #918972 | #7e8794 |
| `--accent` | #1e4f8f | #8fb4ea | #71a2e1 | #6d9de0 | #5b93e0 | #1e4f8f | #8fb4ea |
| `--on-accent` | #ffffff | #10233f | #0c2b57 | #071830 | #0b0c0e | #ffffff | #10233f |
| `--yes` | #1e6b3a | #7fcf98 | #8fe0a8 | #84d79d | #6fcf8f | #1e6b3a | #7fcf98 |
| `--no` | #b3261e | #ff8f86 | #ffaca5 | #ff9f97 | #ff8a80 | #b3261e | #ff8f86 |
| `--grid` | #cfd8d2 | #2a3038 | #1d4682 | #13305a | transparent | #b9c9dc | #333b47 |
| `--grid-v` | = `--grid` | = `--grid` | = `--grid` | = `--grid` | transparent | transparent | transparent |
| `--grid-size` | 16px | 16px | 20px | 20px | 20px | 28px | 28px |
| `--shade` | #d9d1ba | #0d0f12 | #0c2b57 | #04101f | #000000 | #d9d1ba | #101216 |
| extra | | | `--mark` #ffd65a | `--mark` #f2c94c | | cover #22344f, tab #c9bf9f, margin #c9584f, tape #e6d58a | cover #101a2b, tab #4a4535, margin #e07a70, tape #8f8350 |

Changed from the owner's mockups, to reach AA (contrast in brackets):

- Story card border #a9a391 (2.2:1 on the paper) becomes `--line` #918972 (3.0 on `--bg`, 3.3 on `--surface`).
- Ink blue #1e4f8f on the Laboratory blue is 1.5:1 and on the Plate black 2.4:1: the accent there is the same ink
  lightened, #71a2e1 on Lab (4.5 on `--bg`) and #5b93e0 on the Plate (6.2 on `--bg`, 5.4 on the cell); the dark
  themes of Story and Notes use #8fb4ea (8.0 and 7.5).
- The mockups' yes/no greens and reds sit on light paper: on the dark grounds they are lightened (table).
- Plate border #3a3d44 (1.7:1) is not a token: borders that carry meaning use `--line` #8f8a7e (5.7:1). The
  Plate digit #f3ead2 folds into `--text`, the counter cell #1a1c20 is `--surface`. The plate glass passes
  every pair as a ground (text 16.5 and 15.7, `--text-2` 9.8 and 9.3, `--line` 5.9 and 5.6, accent 6.5 and 6.2):
  it becomes `--glass` #050506 and `--glass-2` #0d0e11, the panel behind a chart on the plate, a top-to-bottom
  fill from `--glass-2` to `--glass` (#437).
- Story muted #5a626d folds into `--text-2` #414a57; the Story margin line waits for #373.

Dark variants: Story is the same squared notebook at night (warm charcoal paper, faint grid, cream ink);
Laboratory is a deeper cyanotype with the same white line and a slightly warmer yellow; Notes keeps the blue cover
and red margin around a charcoal ruled page. They wait for the design reviewer's approval on the screenshots of #371.

