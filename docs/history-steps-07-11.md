# Historical step sequences, chapters 7 to 11 (#507)

Research and plan only: no chapter data, i18n or code changes. Chapters 2 to 6 are in `docs/history-steps.md`.
The step shape and the acts (`bet`, `choose`, `bench`, `overlay`) are the ones posted on #507.

**Labels.** **R** = read this session (16/12/2026), with URL and page. **D** = from the chapter data, read in an
earlier session and not re-read now. **M** = not read: memory, to verify before it enters the data.
**Rec.** = reconstruction (the step's framing is the game's, not a documented scene).

Sources read this session, cited by tag:
- **[G]** Gehrenbeck, Physics Today 31(1), 34-41 (1978), page scan OCR: https://aip.brightspotcdn.com/PTO.v31.i1.34_1.online.pdf
- **[SCP]** Schrödinger, *Collected Papers on Wave Mechanics* (1928), archive.org text: https://archive.org/download/in.ernet.dli.2015.211600/2015.211600.Collected-Papers_djvu.txt
- **[B1]** Born, Z. Phys. 37, 863 (1926), Delphenich translation, neo-classical-physics.info `born_-_qm_for_collisions_i.pdf`; **[B2]** Born, Z. Phys. 38 (1926), informationphilosopher.com `QMCollisions1_1926.pdf`
- **[L]** Lorentz to Schrödinger, 19 June 1926, *Letters on Wave Mechanics*, erenow.org letters-on-wave-mechanics/22.php
- **[PR33]** Anderson, Phys. Rev. 43, 491-494 (1933), scan: https://www.nssp.uni-saarland.de/lehre/Vorlesung/Kernphysik_SS19/History/Papers/Anderson.pdf
- **[ARX]** Martinez et al., "The authentication of the positron 1931-1934", https://arxiv.org/pdf/1910.06042
- **[SEP]** Stanford Encyclopedia, "Bell's theorem", https://plato.stanford.edu/entries/bell-theorem/ (history sections)
- **[FJ]** Freire Junior, "Alain Aspect's experiments on Bell's theorem", https://arxiv.org/abs/2212.05535
- **[GRA]** Grangier, Roger, Aspect, Europhys. Lett. 1, 173-179 (1986): courses.physics.illinois.edu/phys513/sp2019/reading/week1/GrangierSinglePhoton1986.pdf
- **[SKE]** Schwindt, Kwiat, Englert, Phys. Rev. A 60, 4285 (1999): https://ar5iv.labs.arxiv.org/html/quant-ph/9908072

These did not load (403 or paywall): the nobelprize.org lectures (Davisson, Thomson, Born, Anderson, Aspect,
Clauser), Nature, royalsocietypublishing.org and the AIP oral histories. Every fact that rests on them is marked M.

Engine numbers come from Node scripts that import `src/engine/*.js` directly. Each
step gives the call, so the reviewer can rerun it with `node -e "import('./src/engine/<file>.js').then(m => console.log(m.<fn>(...)))"`.

Each step also gives one **Newcomer** line, the owner's rule: what a first-time player with no physics must already
have been told, and what they will likely misread. A step whose task does not fit in one plain sentence is
marked **not playable yet**.

---

## Chapter 7, electron waves: 4 playable steps (+1 argument, +1 "today")

| # | Date, person, place (player assists) | Experiment or argument | Observed | Conclusion then, and why reasonable | Source, label |
|---|---|---|---|---|---|
| 7.1 | 1921, Davisson and Kunsman, Western Electric (New York) | Slow electrons on polycrystalline nickel; a collector swept over 135° counts electrons that come back with almost no energy loss | About 1 % comes back elastic; intensity has bumps with angle | The bumps are a map of the atom's electron shells, like Rutherford's alphas probing the nucleus (Science 54, 523). 1921 is the age of the Bohr atom | R [G] p. 36 |
| 7.2 | 1921-23, same | Five more metals (platinum among them), better vacuum | "Uniformly unimpressive"; Kunsman leaves, Davisson drops it | A dead end: the shell reading is not confirmed | R [G] p. 36 |
| 7.3 | 5 Feb 1925, Davisson and Germer | Accident: target badly oxidised; long heating in vacuum and hydrogen; tube back 6 April | 29 April curves like 1921; mid-May sudden sharp beams. Cut open with F. F. Lucas: about ten large crystal facets | The pattern comes from the arrangement of atoms in the crystal, not from the atom. They decide to grow one single crystal | R [G] pp. 36-37, fig. 4-5. Cause: "cracked trap" [G], "liquid-air bottle exploded" in Phys. Rev. 30, 705 (D) |
| 7.4 | Apr 1926, same, single crystal | Beam normal to the face, collector over colatitude and azimuth, looking for "transparent directions" | Colatitude curves "essentially nothing"; weak threefold symmetry | Their own expectation fails to show: beams along open lattice directions, no waves involved | R [G] p. 37 |
| 7.5 | Aug 1926, Oxford, British Association (argument) | Born cites Davisson and Kunsman's 1923 platinum curves as evidence for de Broglie's waves; Davisson shows his new curves to Born, Franck, Hartree | Discussion | Davisson studies Schrödinger on the voyage home | R [G] pp. 37-38 |
| 7.6 | 6-10 Jan 1927, Calbick, Germer, Davisson, Bell Labs | Voltage scan at fixed angle, then colatitude and azimuth at the bump | Bump at **65 V where 78 V was calculated**, colatitude 40-45°; 10 Jan azimuth curve shows threefold symmetry: "First Appearance of Electron Beam" | Beams exist and move with voltage, but sit off the simple wave formula: a contraction factor of about 0.7 is needed (Nature, March 1927, cautious title) | R [G] pp. 38-39, fig. 6 |
| today | Dec 1927, Phys. Rev. 30, 705; G. P. Thomson and Reid, Aberdeen, June 1927 | 29 of 30 beams explained once the electron's refraction entering the crystal is allowed for; Thomson's rings through celluloid, then platinum | | Unlocks after 7.6 | R [G] pp. 39-40; Thomson: search snippets only (Nature 119, 890) |

The 54 V / 50° peak the chapter uses is the textbook choice from the December 1927 paper (D, Table I p. 722):
correct as a value, but **the first beam was 65 V** (R [G] p. 38).

**Acts.**
- 7.1 `bench` (rec.): set up beam, polycrystal and collector; sweep the angle; the player sees bumps. Task, from
  Davisson: "count how many electrons bounce back at each angle". Judge: the bumps are small and smooth.
- 7.2 `choose`: pick another metal; the curve stays unimpressive. Can be folded into 7.1 as a second run.
- 7.3 `bet`: same sweep after the accident: "will the curve look like before?" Then the sharp beams appear.
- 7.4 `bet` on "transparent directions" (the chapter's existing `transparent` card): "a beam at the same angle at
  every speed". Weak or nothing at the angles they tried.
- 7.5 no act: a scene (Born's lecture) that hands the player de Broglie's formula for the first time.
- 7.6 `choose` the voltage: the beam appears near 65 V; the player predicts the voltage from the formula (78 V) and
  sees the beam arrive early. The existing `bench` with the moving peak is the chapter's final step.

**Not yet known at each step** (dated glossary): electron wave, wavelength of the electron, de Broglie, diffraction,
grating (for electrons): not before 7.5 (Aug 1926). "Wave mechanics", Schrödinger: not before 7.5. "Electron
diffraction": 1927, and D and G avoid it even then. Refraction or inner potential of electrons: after Nature 1927
(today layer). Bell Laboratories as a name: 1925 (7.1 and 7.2 are Western Electric).

**Engine** (`src/engine/waves.js`).
- `crystalPeakColatitude(V, 2.15e-10)` gives 54 V → 50.9°, 65 V → 45.0°, 78 V → 40.2°, 32 V → none
  (threshold `firstOrderThreshold(2.15e-10)` = 32.5 V). So 7.6's "78 V calculated at 40°" is the engine's number.
  **Missing**: the observed 65 V needs a refraction (inner potential) option, so that the bare formula fails
  where it failed in January 1927 and the corrected one holds in December.
- `collectorCurve` can draw the single-crystal beam. **Missing**: a polycrystal model (7.1-7.3: smooth curve with
  small bumps) and the "transparent directions" model with no beams for 7.4. Today's polycrystal is a bench hint.

**Newcomer.**
- 7.1: needs "electrons are tiny charged bits; we shoot them at metal and count those that bounce back at each
  angle". Will misread the bumps as meaningful (correct for 1921: that is what Davisson thought).
- 7.3: needs "the metal was ruined and heated for a long time". Will not know why heating changes crystals: say
  "it turned into a few big crystals" (seen through a microscope).
- 7.4: plain enough: "do beams come out along the gaps between rows of atoms?"
- 7.6: needs the formula as a tool from Davisson, not as truth. Will misread "65 instead of 78" as their own
  mistake. The task must say the formula's number is a guess to check.
- 7.5 is not playable (an argument), and is a scene.

**Spoilers in today's texts** (before the player's success):
- `ch07.intro` explorer: "In 1924 de Broglie proposes that an electron has a wave too": names the winning idea
  before the first measurement.
- `ch07.depthSample`: explorer "Electrons leave the crystal only in certain directions, like a wave";
  enthusiast "The peak moves with the voltage, as de Broglie's wave requires"; researcher "follows the grating
  formula with the wavelength h/p". All three state the outcome.
- `ch07.ladder.idle`: "Look at the drawings under the cards: does the peak stay put or move?"
- `ch07.ladder.point`: "did the peak stay put or move?" (fine after a failure, but points to the other card).
- `ch07.hint.polycrystal` (bench): "You need one big crystal": gives away 7.3's lesson if 7.1 becomes a step.
- `ch07.hint.transparent`: "Change the voltage: the peak moves" (after a failure: fine today, a spoiler in 7.4).
- Notebook `elsasser` unlocks at the de Broglie verdict (fine); `accident` at `read` (fine as a step 7.3 page).

---

## Chapter 8, where the electron is: 3 playable steps, 1 of them reconstruction; "today" for the measurement

No 1920s experiment measured where the electron is in hydrogen (M; none found this session). The dispute of 1926
was argued, not measured. The chapter stays a modern ideal measurement (docs/chapters.md), with the 1926 arguments
as steps that the engine can show.

| # | Date, person, place | Experiment or argument | Observed | Conclusion then, and why reasonable | Source, label |
|---|---|---|---|---|---|
| 8.1 | 1913, Bohr, Manchester and Copenhagen | Circular orbits; light only in jumps between them | Balmer lines and the Rydberg constant from e, m, h | The electron is on a circle of fixed radius: no free parameter, the numbers come out | M (Phil. Mag. 26 in the data: D) |
| 8.2 | Jan-May 1926, Schrödinger, Zurich | Levels as eigenvalues of a wave equation, "like the nodes of a vibrating string" | Same hydrogen levels, no added whole-number rule | The levels come out by themselves | R [SCP] p. 1, received 27 Jan 1926 |
| 8.3 | Jun 1926, Schrödinger, Part IV; Naturwiss. 14 (1926) | ψψ̄ as a weight function; behind it "very real ... fluctuations of the electric space-density"; for the oscillator a wave group "always remains compact" and he expects the same for hydrogen | (argument) | The electron is a spread charge or a compact packet: continuous, visualisable, no jumps | R [SCP] Part IV pp. 120-121; transition paper pp. 41-44 |
| 8.4 | 19 Jun 1926, Lorentz, Haarlem (letter) | Twelve-page calculation: packet on a hydrogen orbit | The packet does not stay together | Packets cannot be the electron: "a serious blow" | R [L] |
| 8.5 | 25 Jun 1926, Born, Göttingen | Collisions in Schrödinger's formalism | Text: Φ "determines the probability"; footnote: "proportional to the square" | The wave gives the probability of a result, and each electron is found whole | R [B1] p. 3; [B2] pp. 1-2 |
| today | 1981, Lohmann and Weigold, Flinders, (e,2e) on atomic hydrogen | Momentum distribution of the ground state | Agrees with the square of the momentum-space function | A momentum, not a position, measurement | M (authors, volume, page unconfirmed this session) |

**Acts.**
- 8.1 `bet` (rec.): Bohr's lines: "will Bohr's numbers give the red hydrogen line?" Engine yes. This is where the
  old idea succeeds.
- 8.2 no measurement: overlay of the same lines from Schrödinger. Can fold into 8.1.
- 8.4 `bet` (rec.): Lorentz's test on the screen: a packet on an orbit, "does it stay together?" **Missing engine.**
- 8.5 + modern `bench`: the existing ideal measurement, one atom per point. This is the only step where the three
  pictures are told apart by data, and it is today's ideal experiment, not a 1926 one: label it so.

**Not yet known**: orbital (Mulliken 1932), probability density as a term, uncertainty (1927), Copenhagen (1955),
"cloud" as a picture of measurements. Before 8.5: the word probability for ψ. Before 8.2: wave function, ψ.

**Engine** (`hydrogen.js`, `bohr.js`, `orbital-sampler.js`).
- `vacuumWavelengthNm(3, 2, HYDROGEN)` = 656.47 nm; `energyEv(1, HYDROGEN)` = -13.598 eV; `orbitRadiusPm(1)` =
  52.918 pm. So 8.1 and 8.2 can be computed.
- `groundProbabilityBeyond(1)` = 0.6767: the modern bench.
- **Missing**: time evolution of a wave packet (8.3 oscillator stays compact, 8.4 hydrogen spreads).

**Newcomer.**
- 8.1: needs "hot hydrogen gives light of a few sharp colours; Bohr has a rule that predicts them". Plain.
- 8.4: needs "Schrödinger hopes the electron is a small lump of wave that goes round". "Does the lump stay a
  lump?" is one sentence, so playable once the engine exists. Will misread spreading as the electron splitting.
- 8.5 modern: needs "each atom gives one point; we use a new atom each time". Will misread the pile of points as
  one electron filmed over time (today's hint `trackingCamera` already answers it).

**Spoilers in today's texts**:
- `ch08.intro` explorer: "He thinks of a smeared charge, Born of a *probability*": names the winning reading.
- `ch08.depthSample`: explorer "each measurement finds it somewhere else"; enthusiast "points pile up into a
  cloud"; researcher "the square of the wave function". All give the outcome.
- `ch08.ladder.idle`: "Look at the drawings under the cards: all at one distance, a smooth mist or many points?"
- `ch08.ladder.point`: "Look for the drawing with the same shape."
- `ch08.hint.oneAtom` (bench): "After the first measurement the atom is no longer as before": says points vary.
- `ch08.hypothesis.dots` explorer: "Each measurement finds it whole, at a single point" is the outcome.

---

## Chapter 9, the positron: 3 playable steps (+2 arguments)

| # | Date, person, place | Experiment or argument | Observed | Conclusion then, and why reasonable | Source, label |
|---|---|---|---|---|---|
| 9.0 | 1930, Dirac, Cambridge (argument) | Holes in the filled sea of negative-energy states | | The holes are protons: only two particles are known | R [ARX] pp. 8-10 quoting Dirac, A 126, p. 362 |
| 9.1 | 1930-31, Millikan and Anderson, Caltech | Vertical Wilson chamber in 15 000 gauss, designed summer 1930; cosmic-ray tracks | Light tracks curving both ways | Particles come from above, so the positive-looking ones are electrons going down or protons going down (Millikan, as Anderson recalled) | R [PR33] p. 491 (chamber, field); Millikan's reading D (E&S 1982, told) |
| 9.2 | 1932, Anderson | Some positive tracks too thin and long for protons | | Direction is the unknown: a lead plate across the chamber will tell | D (`millikanPlate`, told); M |
| 9.3 | 2 Aug 1932, Anderson, Norman Bridge Lab | 6 mm lead plate | In at Hρ 2.1×10⁵ (63 MV), out at 7.5×10⁴ G cm (23 MV): moving upward; positive. A proton of that curvature: 300 kV, range about 5 mm **in air**; track over 5 cm | A positive particle of electron-like mass. "Two electrons" (1 in 500 exposures), "electron in at 20, out at 60 MV" (untenable) ruled out | R [PR33] p. 491 and fig. 1 caption, pp. 491-492 |
| 9.4 | Sep 1932 to Mar 1933, Anderson | 1300 photographs, 15 positive tracks; 11 mm plate photo | Mass below 20 mₑ, charge below 2e | "Positron"; thought ejected from nuclei, no mention of Dirac | R [PR33] abstract, p. 493 |
| today | 1931 Dirac's anti-electron; early 1933 Blackett and Occhialini, Cavendish | Counter-triggered chamber, showers with both signs | | Light positives linked to Dirac's theory | R [ARX] p. 10 (Dirac quote), pp. 11, 18; B-O paper M |

**Acts.**
- 9.1 `bet` (rec.): "the particle came from the sky: what sign is it?" The player reads the curvature as Millikan
  did: an electron going down. This is the old reading succeeding.
- 9.2 `bench`: choose what to add to the chamber to learn the direction (the plate). Exists as a bench choice.
- 9.3 the existing `bench`: the three readings, measurements of the two radii and the track length.
- 9.0 and 9.4 are scenes, not playable.

**Not yet known**: positron, negatron (March 1933); antimatter, antiparticle, pair production (after 1933, M);
anti-electron (1931, and not known to Anderson's group as a guide, M). Neutron: February 1932, so available in
August 1932.

**Engine** (`cloud-chamber.js`, `range-air.js`).
- `momentumFromRigidity(75000)` = 22.48 MeV/c, `momentumFromRigidity(210000)` = 62.96 MeV/c.
- `kineticFromMomentum(22.48, ELECTRON_REST_ENERGY_MEV)` = 21.98 MeV; with the proton rest energy 0.269 MeV.
- `protonRangeAirCm(0.269)` = 0.384 cm (Anderson: about 5 mm). `trackRadiusCm(22.48, 15000)` = 5.0 cm.
- Everything in 9.1-9.3 is computable. **Missing**: an energy-loss model in lead (today the two radii are inputs
  from the photograph, not an outcome of the engine).

**Newcomer.**
- 9.1: needs "a magnet bends negative particles one way, positive the other"; will think the sign is shown by the
  bend alone, without knowing the direction. That is the historical trap: keep it.
- 9.2: needs "a particle loses energy crossing lead, and a slower particle bends more". Without that the plate means
  nothing.
- 9.3: needs "protons are heavy and stop quickly in air". Will misread the axis question (track length) as a
  drawing question.

**Spoilers in today's texts**:
- `ch09.intro` explorer: "One trail bends the wrong way" (mild); enthusiast "But some positive tracks are too thin
  and too long for a proton": excludes the proton before the bench.
- `ch09.depthSample`: explorer "A track goes up and curves like a positive charge"; enthusiast "the particle goes up
  and is positive". The outcome.
- `ch09.anecdote.diracProtons` (`read`): "He thinks the holes are protons. He is wrong.": announces a new particle
  before the photograph.
- `ch09.hypothesis.positive` explorer: "it is far lighter than a proton": the hypothesis states the measured result.
- `ch09.ladder.idle`: "Look where the track curves more."; `ladder.point`: "That is where the particle leaves."

---

## Chapter 10, Bell: 5 playable steps (+2 arguments, +1 "today")

| # | Date, person, place | Experiment or argument | Observed | Conclusion then, and why reasonable | Source, label |
|---|---|---|---|---|---|
| 10.0 | 1935, Einstein, Podolsky, Rosen, Princeton; Bohr, Copenhagen (arguments) | Two separated particles; criterion of reality; Bohr's reply on the whole arrangement | | Most took Bohr as having settled it, and von Neumann's 1932 proof as excluding hidden variables | R [SEP] EPR section; [FJ] p. 2 |
| 10.1 | 1950, Wu and Shaknov, Columbia | Annihilation photons, Compton scattering at 90° vs 0° between the scattering planes | Coincidence ratio near the predicted value | Agrees with QM. Cannot test local models: Compton scattering is not a ± measurement on a chosen axis | R [SEP]; numbers M |
| 10.2 | 1964, Bell, CERN and SLAC (argument) | Theorem: local hidden variables obey an inequality QM violates | | A question for the laboratory, slowly noticed | R [SEP]; [FJ] pp. 2-3 |
| 10.3 | 1972, Freedman and Clauser, Berkeley | Calcium cascade, pile-of-plates single-channel polarisers, 200 h | Violation by 6.5 standard deviations | Agrees with QM, against local theories | R [SEP] |
| 10.4 | 1973, Holt and Pipkin, Harvard (unpublished) | Mercury-198 cascade | Agrees with the local bound, about 4 sd from QM | A real tie between two laboratories | R [SEP]; [FJ] p. 4 |
| 10.5 | 1976, Clauser (Berkeley) with another mercury isotope; Fry and Thompson (Texas A&M) with a laser | | QM again; Fry and Thompson in 80 min | Tie broken; Clauser suspects strain in Harvard's bulb | R [SEP]; [FJ] p. 4 |
| 10.6 | 1981-82, Aspect, Grangier, Roger, Orsay | Laser-excited cascade, two-channel polarisers | S = 2.697 ± 0.015 against 2.70 ± 0.05 predicted | Strongest violation to date | R [FJ] p. 5; S value via search, and D (`aspect1982`) |
| today | Dec 1982 Aspect, Dalibard, Roger (switches 6.7 and 13.3 ns, 43 ns light time, periodic); 2015 Delft, Vienna, NIST | | Hensen S = 2.42 ± 0.20 | Loopholes closed one by one | R [SEP]; [FJ] p. 5 |

**Acts.**
- 10.1 `bet` (rec.): "two scatterers, at right angles or parallel: will the coincidences differ?" Yes, as QM said;
  the player then learns it does not tell local from quantum (a judgment step).
- 10.3 `bench`: set the two polariser angles (22.5° and 67.5°), count for hours. Error bar shrinks slowly.
- 10.4 `bet`: same measurement, Harvard's result. The player sees the bound hold. **Not computable as physics:**
  the outcome came from an apparatus fault. Show it as data read from the paper, labelled, or skip.
- 10.5 `choose`: repeat with a different lamp; QM again.
- 10.6 the existing `bench`, Aspect's static run.

**Not yet known**: entanglement (Schrödinger 1935, rare until the 1980s), Bell inequality (after 1964), CHSH (1969),
loophole, nonlocality, Tsirelson (1980). At 10.1 and earlier: no "Bell", no inequality, no S, no "wall".

**Engine** (`bell.js`, `qubit2.js`). `chshS(bellPair(), {a:0, aPrime:45°, b:22.5°, bPrime:67.5°})` = 2.8284;
`correlation(bellPair(), 0, 22.5°)` = 0.7071. **Missing**: (1) a local hidden-variable model to run against the
same angles (the old idea has no engine to succeed or fail); (2) imperfect polariser and detector efficiencies
and visibility, so that S comes out at 2.70 and the 1972 single-channel quantity at its value; (3) Compton
polarimetry for 10.1. Only 10.6, ideal, can be computed today.

**Newcomer.**
- 10.3: needs "two lights from the same atom; each goes through a filter you can turn; we count when both pass".
  Will misread the angle as the angle of the light, not of the filter.
- 10.4: will read the Harvard result as their own error. The task must say who measured it.
- 10.2 (Bell's theorem) cannot be stated in one plain sentence as a task: **not playable**, a scene.

**Spoilers in today's texts**:
- `ch10.intro` enthusiast "every local theory has a limit that
  quantum mechanics..." (states the violation).
- `ch10.depthSample`: explorer "together they pass the wall"; enthusiast "exceed the limit"; researcher "rules out
  local hidden-variable models". The outcome.
- `ch10.hypothesis.quantum` explorer: "With the right angles S passes the wall."
- `ch10.ladder.idle`: "One card keeps S below the wall, the other takes it above."
- `ch10.hint.lamp` (bench): fine.

---

## Chapter 11, one photon at a time: 4 playable steps (+1 "today")

| # | Date, person, place | Experiment or argument | Observed | Conclusion then, and why reasonable | Source, label |
|---|---|---|---|---|---|
| 11.1 | 1909, G. I. Taylor, Cambridge, idea from J. J. Thomson | Shadow of a needle, gas flame dimmed by smoked glass, exposures up to 2000 h | "In no case was there any diminution in the sharpness of the pattern" | Thomson's uneven energy in light did not show: the light was perhaps not feeble enough | Quote S (skullsinthestars.com 2018); 2000 h D (p. 115); original not read this session |
| 11.2 | 1956, Hanbury Brown and Twiss, Jodrell Bank | Mercury lamp, half-silvered mirror, two photomultipliers | Fluctuations correlated (bunching) | Purcell: a fluctuation effect of classical waves; no proof of light quanta | S (secondary only) |
| 11.3 | 1974 Clauser, Berkeley; 1977 Kimble, Dagenais, Mandel, Rochester | Cascade light on a beam splitter; resonance fluorescence | Fewer coincidences than any classical wave allows | First signs against a classical field | Cited as refs 3-4 in [GRA] (R); numbers M |
| 11.4 | 1985 (received 11 Nov), Grangier, Roger, Aspect, Orsay | Triggered gate 9 ns after the first photon of the cascade; two detectors behind a beam splitter; then a Mach-Zehnder | α = 0.18 ± 0.06 (classical ≥ 1); 9 coincidences against at least 50; visibility above 98 % | One quantum is detected only once, yet interferes | R [GRA] pp. 173-178 |
| today | 1999, Schwindt, Kwiat, Englert, Los Alamos | Half-wave plate marks the path | V² + K² = 0.976 ± 0.017 | Visibility falls as the path is marked | R [SKE] |

**Acts.**
- 11.1 `choose`: smoked-glass plates and exposure; the fringes stay sharp. The old idea (light as a classical wave)
  succeeds.
- 11.2 `bet`: two detectors on a lamp: "will they click together more than by chance?" Yes, classical waves predict
  it.
- 11.4 `bench`: gate on, count coincidences, α < 1; then the interferometer, fringes one quantum at a time.
- 11.3 folds into 11.4's scene or is a short `bet`.
- The wave plate (today's chapter bench) is a 1999 step, not 1986: it moves to "today" or becomes an extra step
  dated 1999.

**Not yet known**: photon (1926); at 11.1 "light quantum" is Einstein's 1905 heresy, not shared. Bunching (1956),
antibunching (mid-1970s), α (1986), heralded (later), which-path knowledge K and V² + K² ≤ 1 (1996).

**Engine** (`anticorrelation.js`, `interferometer.js`).
- `gateProbabilities(SINGLE_PHOTON, 0.1).alpha` = 0; `gateProbabilities(poissonPhotonNumber(0.01, 10), 0.1).alpha`
  = 1.000; a thermal distribution passed as an array gives α = 1.999 (bunching, 11.2).
- `visibility(0)` = 1, `visibility(π/4)` = 0.707.
- **Missing**: a photographic-plate fringe pattern built from weak classical light (11.1), and the gate-width
  dependence of α (`α` vs N·w, GRA fig. 3).

**Newcomer.**
- 11.1: needs "light makes stripes behind a needle; Thomson thinks very faint light might blur them". Plain.
- 11.4: needs "a first flash tells us a second one is coming; we watch two detectors only then". Will misread α
  as a probability.

**Spoilers in today's texts**:
- `ch11.intro` explorer: "In 1909 Taylor sees the fringes stay in feeble light, which does not prove one photon at
  a time. In 1986 Orsay manages it.": the outcome of 11.1 and 11.4 at the start.
- `ch11.depthSample`: "The oscillations fall because the path is written in the photon" and the two others: the
  outcome.
- `ch11.hypothesis.woottersZurek`: "even knowing quite a lot, the fringes stay almost full": the outcome.
- `ch11.ladder.idle`: "Look at the drawings under the cards: do the oscillations stay full or get lower?"
- `ch11.hint.lamp` (bench): "it does not prove a single quantum arrives": tells 11.1's conclusion.

---

## For the physics reviewer: errors or discrepancies in today's texts

1. ch07 `accident`: the cause in Phys. Rev. 30, 705 (D, "liquid-air bottle exploded") differs from Gehrenbeck's
   "cracked trap" (R [G] p. 36). Keep the article's wording, note the other.
2. ch07 `accident` explorer: "it turns into a few large crystals". Gehrenbeck (R p. 37) gives about ten facets,
   and the single crystal of 1926 was a deliberate later step. "A few" is defensible; "No accident, no peaks"
   overstates, since the single crystal came from a later choice.
3. ch07: the chapter's first measurement at 54 V is the 1927 paper's value. The first beam seen was 65 V where 78 V
   was calculated (R [G] p. 38). Not an error in the data; an error if a step says "the first peak, 54 V".
4. ch08 `hint.oneAtom`: "After the first measurement the atom is no longer as before" is close to
   "measurement disturbs" (forbidden list). Rephrase as "each point needs a freshly prepared atom".
5. ch08 `hypothesis.charge`: Schrödinger set ψψ̄ in configuration space and derived a real-space density per
   particle (R [SCP] p. 120). For hydrogen's one electron the two coincide: fine, but do not generalise it.
6. ch09: "a proton would stop in 5 mm" must say **in air** (R [PR33] p. 491). `hint.proton` "would stop in less
   than half a centimetre" is fine if the chamber gas is understood; the engine gives 0.38 cm in air.
7. ch10 `hypothesis.local` explorer, "like two gloves in two boxes": allowed for this card only (data note).
8. ch11 `intro` explorer: "In 1986 Orsay manages it": the measurements are from 1985 or earlier (received 11
   November 1985, R [GRA]).
9. ch11: the chapter's bench (wave plate) is a 1999 experiment (R [SKE]) placed in a chapter dated 1986.
10. ch11 `threeMonths`: "2000 hours" is D (p. 115); this session's sources disagree (a Cambridge caption gives 400
    h). Re-read p. 115 before the step data.
