# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html): patch for a bug, minor for a chapter or a feature,
major when an old save no longer loads.

## [Unreleased]

### Added

- Classical engines for chapters 3 and 4: Rutherford single scattering (collision diameter, fraction beyond an angle, 1/sin⁴ per solid angle, sampled deflections), Thomson compound scattering in logarithms, Bohr orbits and the classical spiral fall (#14).
- Classical engines for chapters 5 and 9: the Stern-Gerlach trace separation and the classical uniform band at one speed, the cloud-chamber track r = p/eB with relativistic momentum, and the proton range in air from the NIST PSTAR table (#298).
- Engines for chapters 2 and 6: photoelectric effect (maximum energy, threshold, Millikan's line of slope h/e, Poisson emission times with no charging delay) and Compton scattering (shift (h/mc)(1 − cos θ), mass as a parameter) (#129).
- Chapter 3 content, Rutherford 1909-1913: data file and Italian and English texts at three depths, from Thomson 1904, Geiger and Marsden 1909 and 1913 and Rutherford 1911. Thomson as compound scattering (beyond ninety degrees tiny, never zero), the one in 8000 on the 1909 platinum plate, the 15-inch shell as Rutherford recalls it in 1936; the prediction is alphas beyond ninety degrees per million (Rutherford about 8.5 on the 1913 gold foil); the engine parameters and the 1913 Table II counts are in the data for the bench and explore of #43 (#40).
- Chapter 4 content, Bohr 1913-1914: data file and Italian and English texts at three depths, from Balmer 1885, Rydberg 1890, Bohr 1913 part I and Franck-Hertz 1914. Levels E_n = −13.6 eV/n² first, then the orbits as "Bohr model, 1913"; four lines in the visible, the fourth line as the prediction (in vacuum, from the engine), Balmer's true prediction the fifth; the classical card as the nuclear atom with classical electrodynamics; Franck and Hertz as they read it, an ionization voltage, as text only for #44 (#41).
- Chapter 5 content, Stern and Gerlach 1922: data file and Italian and English texts at three depths, from Stern 1921, Gerlach and Stern 1922 (Z. Phys. 9, both articles) and Friedrich and Herschbach 2003. The classical card is the expectation Stern wrote down to test it (Larmor precession, a continuous band), the other card two traces from Bohr's model; the cigar as Stern recalls it (smoke, as the 2003 test showed), Goldman's cheque as Born recalls it; open problem: the alignment without collisions, the missing perpendicular direction and the anomalous Zeeman effect; the 1925 epilogue (Pauli, Uhlenbeck and Goudsmit) as text only, the reading with spin from 1927; the 1922 trace sizes and the engine parameters for the bench of #48, magnets in sequence for explore as a present-day experiment (#45).
- Chapter 8 content, Schrödinger and Born 1926: data file and Italian and English texts at three depths, from Schrödinger 1926 parts I and IV, Born's collision note (paraphrased from a translation), Pauli 1926-27 and the 1935 cat as a criticism. Three cards: Bohr's fixed circle, Schrödinger's smeared static charge, Born and Pauli's points; the prediction is how many of 100 position measurements fall beyond 53 pm (68 from the engine); the lab as an ideal modern experiment, the colour as the computed sign of psi, not a measurement; data for the bench and explore of #53 (#51).
- Chapter 9 content, Anderson 1932: data file and Italian and English texts at three depths, from Dirac 1930 and 1931, Anderson in Science 1932 and Phys. Rev. 41 and 43, and Blackett and Occhialini 1933. Three readings of the photo of 2 August 1932 (an electron coming down, a light positive particle going up, a proton), the lead plate giving the direction, «positron» and «negatron»; data for the cloud-chamber track r = p/eB (#54, #298).
- Waves engine for chapters 7 and 11: de Broglie wavelength, crystal peak of Davisson and Germer and the bench collector curve, Gaussian slit spread and hits with sigma_x sigma_p = hbar/2, sharp slit first minimum, biprism fringes that build up one electron at a time (#19).
- Two-qubit engine for chapter 10: the Bell pair (|HH⟩ + |VV⟩)/√2 as a view of the n-qubit state vector, correlation cos 2(a − b), CHSH S exact and estimated from measured pairs with an error bar that settles, each side alone a coin (#16).
- Interferometer engine for chapter 11: Mach-Zehnder as a view of the state vector with one click per photon, a polarization marker in one arm (visibility |cos φ|, distinguishability |sin φ|), and single-photon anticorrelation behind a beam splitter (α = 0 for one photon, 1 for Poisson light, the classical bound) (#325).

### Changed

- Chapter 1 hypotheses: the explorer cards of Wien and Planck name the far infrared instead of «that wavelength» (nothing before it on screen), and Wien no longer implies a temperature threshold; the hypothesis and choice thumbnails name their axes, Light and Temperature, inside the same 320×120 drawing (the card below does not move), still hidden from screen readers since the card text describes the shape (#285).
- Chapter 1 prediction: the explorer «I don't know» choice has its own drawing, a question mark on the same empty Light and Temperature axes, as large as the two hypothesis drawings (#235).
- Chapter 2 content (Einstein and Millikan, 1905-1916): data file and Italian and English texts at three depths, from Hertz 1887, Lenard 1902, Einstein 1905 and Millikan 1916 read on the originals; lithium as the metal (threshold in the visible), red, green and violet mercury lines, Millikan's line in explore with sodium for comparison; reviewed by the physics reviewer (#39).
- Home: the timeline is built from the chapter registry data/chapters/index.json. A chapter marked `coming` shows only «The next chapter is coming soon» and is never fetched; it joins the game when its data and texts arrive and the mark is removed, with no code change. With two playable chapters the recommended one (the first not finished, or the one in progress) has a lit border and breathes once when the home opens (still with reduced motion), the question of a chapter whose previous one is not finished is grey, and the bottom button names the chapter by its year («Riprendi: 1900»). Opening a chapter other than the loaded one reloads the page on it; the save still holds one chapter (#249).
- Start: the page shows the game title and a three-segment loading indicator from the first paint, in HTML and CSS only (no script), on both themes; the title sits exactly where the home title appears, the indicator shows after 0.5 s and is still with reduced motion, and the home fades it out in 160 ms (#284).
- Chapter 1 details: once the depth is chosen, the year appears above the introduction like a date stamp with a soft thud, once per opening; hypothesis thumbnails draw their curve from left to right in 0.6 s when they come into view, once per session; when the measurement starts the chosen curve and your prediction draw themselves before the first point; the points counter turns like a mechanical counter. With reduced motion everything is still (#37).
- Explore: three reference marks above the temperature slider, candle flame and incandescent bulb (colour temperatures about 1900 K and 2800 K) and the Sun's surface (effective temperature 5772 K, shown once its challenge is done); the mark near the current temperature lights up and the slider's spoken value names it; a note says the references are approximate, since none of these sources is a black body (#240).
- Explore: the temperature slider and its − and + step by 100 K for the explorer, 50 K for the enthusiast and 10 K for the researcher; enthusiast and researcher also read the temperature in °C, as on the prediction axis (#236).
- Explore: the black body is a smooth cylindrical furnace (longer, 96 segments, lit from the left so its side reads on the dark theme), with less perspective from one camera for the whole game (FOV 30 at distance 4.64, same framing) and a balanced margin under it; the hole stays at least 56 px (#246).
- Home: the bottom button starts, resumes or explores the chapter (it was the orbital lab); Orbitals and Qubit sit in a Labs row above it; the title and one button for the other language replace the Italiano/English pair; no more empty third of the screen; the card fits its content and the current stage is visible on the light theme (#248, #247).

### Fixed

- Chapter 1 bench: the − and + view buttons are drawn as 24 px icons with the same stroke as the turn and reset arrows, so all five read with the same weight in light and dark on any phone font (#229).
- Chapter 1 bench: an empty tap, a quick turn or pinch and another empty tap no longer count as a double tap, so the view stays where the finger left it instead of jumping home (#217).
- Axis prediction: the reading shows two decimals at every depth, as the result legend and "How it went" do; a saved prediction outside the axis is brought back inside it when the chapter resumes (#234).
- Chapter hypotheses: with text at 200% the idle hint line no longer pushes the first card down when it appears, because the line keeps room for it from the start; the curves on the cards are drawn with 64 samples, so Wien's no longer shows corners (#209).
- Progress file: a second tap on Replace while the page reloads no longer shows "Saving does not work on this phone"; the first replace already saved (#265).
- Progress file: a file that puts an instrument in a bench place that is not its own is refused as invalid, instead of loading with that place silently empty (#266).
- E2E: the bench double tap sends its two taps through CDP with their own timestamps 120 ms apart, so a loaded machine no longer stretches the gap past the 300 ms window; a new case checks that two taps 475 ms apart leave the view turned (#279).
- Chapter with text at 200%: the Notebook button wraps under Back instead of being cut at the right edge, and the two prediction bars widen and wrap their labels instead of overlapping; keyboard and screen reader focus no longer stops under the bottom action button, because the chapter's scroll padding follows the button's measured height. New checks: e2e for every chapter stage at 360 and 320 px with text at 200% and for focus above the action band, and a unit guard that keeps the build under 1.5 MB as served (gzip; today 0.54 MB, three.js 79% of it) (#269).
- E2E: the still-bench check waits for three browser frames before it trusts a frame count, so a slow first frame under load no longer fails it (#36).
- After "Play again" the phone's Back from the first stage returns to the home, instead of walking back through the run just finished (#256).
- Axis prediction: on a 360×640 phone "I don't know" is visible without scrolling (gaps, bars and reading a little more compact) (#237).
- Home: at 360 px in English the language button stays on the title row (#253).
- Chapter 1 explore: on a small phone the 3D box is taller (the chapter title is hidden on this stage only, still read by screen readers), the peak line no longer ends under the bottom button, the hole is smaller than the face and the cavity reads as a cylinder (lighter end faces, less turned) (#239).
- Chapter 1 bench: the detector is called "Residual rays and thermopile", short enough to be read whole in its place on a phone (#231).
- Charts: the reference line at 1 is a faint solid line, so it no longer looks like the dashed "Your prediction" curve (#224).
- Chapter 1 hypotheses, researcher depth: Planck's card no longer speaks of "its physical meaning" for two constants; in December the October constants are expressed through h and k, each with its meaning (#218).
- Chapter 1 hypotheses: Planck's card shows the formula as he wrote it on 19 October, in wavelength with the constants C and c (no h and k before December 1900); Wien's card uses the same symbols; Rayleigh and Jeans in today's notation per unit wavelength (#206).

### Added

- Phone checklist (`docs/phone-checklist.md`) with the first run on emulated phones: start times on a normal and a slow phone, empty and full cache; e2e for the app in the background and back, for the audio started by the first tap and for the action buttons above the bottom safe area (#38).
- E2E: chapter 1 played end to end at the three depths on WebKit and Chromium, in Italian and English, with a reload halfway, Play again and the progress file; the gap sentence is compared with the engine output (#36).
- Settings: "Your progress" saves the chapter progress to a .json file and loads it on another phone or browser; before replacing it shows where the file is and where you are, and asks; a broken file, one from another game or chapter, one over 16 KB or with unknown values, and one from a newer version are refused with a message and change nothing (#24).
- Home: a finished chapter stays "Finished" after a visit to explore; "Play again" at the end of "How it went" replays it from the first stage and keeps it finished, with the explore challenges and the notebook (#251).
- Home: a timeline with the chapter card (year, title, the chapter's question, its state and three stage marks); after closing the page the card says where to resume ("Resume at stage 2 of 3: the test") and one tap goes back to that point; the black 3D canvas no longer shows behind the home (#22).
- Chapter 1 explore: an ideal black body in 3D at the top of the screen, a cavity whose hole takes the colour of the temperature (colour, not brightness), with the open challenge and the − and + buttons right below; without WebGL a coloured disc (#33).
- Chapter 1 prediction, enthusiast and researcher: a mark on an axis with − and + (signal at 1400 °C in multiples of the signal at 1000 °C, step 0.1 or 0.05), shown as a dashed mark on the result and recalled in "How it went"; the explorer keeps the drawings (#30).
- Chapter 1 bench: buttons to turn (↶ ↷, 15° a tap) and zoom (− +, up to 2.5×) the 3D bench without gestures, usable by keyboard; at a limit the button stays focusable and shows it is off; reset sits at the bottom centre (#211).
- Chapter 1 bench: turn the 3D bench with a horizontal finger (within ±70°), pinch to zoom up to 2.5×, double tap on empty space or "Reset view" to go back; a vertical finger still scrolls the page, a turn or a second finger is never a tap, the return is instant with reduced motion (#171).
- Chapter 1 idle aids: after 20 s without action the free places on the bench pulse (a solid border with reduced motion), and on the hypotheses screen the line points to the drawings under the cards; nothing is saved, the count stops off the stage, with the page hidden or a panel open (#201).
- Chapter 1 aid ladder: after a hypothesis that does not hold the hypotheses screen says where to look; after two, "Ask Rubens" opens his account; after three, "Show me" puts the measurements over every card. Nothing is marked, nothing is lost (#32).
- Chapter 1 bench: places and instruments fit above the action band on a 360 px phone (shorter 3D view, compact places and tools); the not-ready label fits one line; the reduce-motion switch follows a phone setting changed while the panel is open (#197, #192).
- Settings: sound and reduce motion are switches with a fixed label (role switch); a switch locked by the phone stays on, never faded. Chapter header in fixed rows (Back and Notebook on top), every stage starts at the top, the main action sits in a band at the bottom; pressed buttons show on iOS (#191, #193, #194).
- Settings: choose Italiano or English from the shell or the depth panel; the change reloads the page and the chapter reopens at the same stage. "Reduce motion" switch, on by itself when the phone asks for it (#25).
- Chapter 1 bench: the bench shows in 3D above the places, ghost until each instrument is mounted (#29, #169).
- Chapter 1 bench: tap an object in the 3D view to use its place, the place for the picked instrument lights up, and the bench fills its box (#171, #175).
- Chapter 1 bench: press a tool in the drawer for a moment and drag it onto its place; with a tool picked, its lit place wins the tap on the 3D view (#171, #177).
- Chapter 1 notebook: three more pages (Planck had defended Wien's law, Rubens on 7 October, the electron charge from the black body) and a clearer rock-salt page (#183).

### Changed

- Chapter 1 bench: sits low on the screen, places keep their height, a mounted instrument stays in the drawer marked on the bench, hint visible with reduced motion; predict charts fill the card (#167).
- Chapter 1 bench: the hint under the 3D view follows the player (pick, lit place, drag after the first tap, removed, all set); the drag ghost stays on one light line inside the screen; lighter detector case in the dark theme; hypothesis curves fill their card (#179, #177, #175, #170).

### Fixed

- Chapter 1 texts: Rubens's visit and Planck's card say the signal grows in a straight line with temperature, not in proportion: the thermopile measures the difference with the diaphragm at room temperature (#202).
- Chapter 1 bench: the drawer drag listens only while the bench is open, and a second press during a drag ends it cleanly (#188, #179).
- Chapter 1 notebook: a save resumed past a moment gets the pages of the moments already passed, also from saves made before the notebook (#183).
