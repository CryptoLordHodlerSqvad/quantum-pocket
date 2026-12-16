# Chapters: sources, hypotheses, engines

Two verification passes on 9 December 2026. The second checked the metadata of every article on Crossref through
its DOI, or on at least two agreeing catalogues when there is no DOI, and read the original text where noted.

Legend next to every reference: **(verified)** = journal, volume, pages, year and authors checked; **(partial)** =
it exists but one detail is not confirmed; **(not found)** = no match, do not use. Annalen der Physik is cited by
series numbering (e.g. 4th series vol. 17), the usual citation; Crossref uses continuous numbering (vol. 322):
same article.

## Final list

1. **1900, Planck**: the black body. Rubens and Kurlbaum, the formula of 19 October, the energy elements of
   14 December.
2. **1905-1916, Einstein and Millikan**: the photoelectric effect. Millikan's straight line as nature's answer.
3. **1909-1913, Geiger, Marsden and Rutherford**: Thomson's atom or a central charge.
4. **1913-1914, Bohr**: the hydrogen lines; Franck-Hertz as a confirming experiment, with their own wrong reading
   stated.
5. **1922, Stern and Gerlach**: two traces. 1925 epilogue: spin (Uhlenbeck and Goudsmit) and exclusion (Pauli).
6. **1923, Compton**: the quantum that bounces.
7. **1924-1927, de Broglie, Davisson and Germer, G. P. Thomson**: matter waves; in "explore" the single slit and
   σx·σp ≥ ħ/2 (Kennard 1927).
8. **1926, Schrödinger and Born**: orbitals in 3D and probability.
9. **1932, Anderson**: antimatter; Dirac cited.
10. **1935-2015, EPR, Bell, Clauser, Aspect, 2015**: entanglement.
11. **1909-1989, one quantum at a time**: Taylor as the question, Grangier-Roger-Aspect as the answer for light;
    Bologna and Tonomura for electrons; V² + D² ≤ 1.

## Sources and hypotheses per chapter

| # | Chapter | Original sources | Hypotheses and formula | The player predicts | Engine |
|---|---|---|---|---|---|
| 1 | Planck | Rubens-Kurlbaum, Sitzungsber. Preuss. Akad. Wiss. Berlin 1900, 929-941, 25 October (verified); Planck, Verh. DPG 2, 202-204, 19 October (verified) and 2, 237-245, 14 December (verified); Rayleigh, Phil. Mag. 49, 539 (1900) (verified); Jeans, Phil. Mag. 10, 91 (1905) (verified); Wien, Ann. Phys. 58, 662 (1896) (not found: DOI not resolved, recheck) | Wien u∝ν³e^(−βν/T); Rayleigh 1900 (ν²T with an exponential factor), the form u=8πν²kT/c³ only with Jeans 1905; Planck u=8πhν³/c³·1/(e^(hν/kT)−1) | Intensity at a new temperature | Radiation |
| 2 | Einstein and Millikan | Einstein, Ann. Phys. 17, 132-148 (verified); Hertz, Ann. Phys. 31, 983-1000 (1887) (verified); Lenard, Ann. Phys. 8, 149-198 (1902) (verified); Millikan, Phys. Rev. 7, 355-388 (1916) (verified) | Classical wave (energy grows with intensity, delay) against K_max = hν − W | Maximum energy and current as frequency and intensity change | Radiation |
| 3 | Rutherford | Thomson, Phil. Mag. 7, 237-265 (1904) (verified); Geiger-Marsden, Proc. R. Soc. A 82, 495-500 (1909) (verified); Rutherford, Phil. Mag. 21, 669-688 (1911) (verified); Geiger-Marsden confirmation, Phil. Mag. 25, 604-623 (1913) (verified) | Thomson: many small deflections, almost never beyond 90°; Rutherford dσ/dΩ ∝ 1/sin⁴(θ/2) | Counts per angle | Classical |
| 4 | Bohr (with Franck-Hertz 1914) | Bohr, Phil. Mag. 26, 1-25, 476-502, 857-875 (verified); Balmer, Verh. Naturf. Ges. Basel 7, 548 and Ann. Phys. 25, 80 (1885) (verified); Rydberg **1890**, not 1888: K. Sv. Vet.-Akad. Handl. 23 no. 11 (verified); Ritz, Phys. Z. 9, 521 (1908) (partial: volume and page confirmed, title not; English version ApJ 28, 237 verified); Franck-Hertz, Verh. DPG 16, 457-467 and 512-517 (1914) (verified) | Classical: the electron radiates and spirals in; Bohr 1/λ = R(1/n₁² − 1/n₂²). Franck and Hertz read their 4.9 V as ionization, not as a confirmation of Bohr | The spectral lines | Atom plus classical |
| 5 | Stern and Gerlach | Stern, Z. Phys. 7, 249-253 (1921) (verified, the proposal); Gerlach-Stern, Z. Phys. 9, 349-352 (verified) and 9, 353-355 (verified: a separate article, the magnetic moment of silver) | Classical: a continuous band; Bohr: two beams (m = 0 excluded). Right for the wrong reason: silver has zero orbital moment, the two beams come from spin (1925), read this way only from 1927 | Where the beams land | Qubit |
| 6 | Compton | Compton, Phys. Rev. 21, 483-502 (1923) (verified); Compton-Simon, Phys. Rev. 26, 289 (1925) (verified); Bothe-Geiger, Z. Phys. 32, 639 (1925) (metadata only, content via Compton-Simon); Bohr-Kramers-Slater, Phil. Mag. 47, 785 (1924) (metadata only, content via Compton-Simon); Debye, Phys. Z. 24, 161-166 (1923) (verified); Clark-Duane, Proc. Natl. Acad. Sci. 9, 413-424 (1923) and Allison-Duane, 11, 25-27 (1925) (read on OCR) | Δλ = (h/mc)(1 − cos θ) against Δλ = 0 | Scattered wavelength at the chosen angle | Radiation |
| 7 | Matter waves | de Broglie, thesis 1924, Ann. de Phys. (10) 3, 22-128 (1925) (verified); Davisson-Germer, Nature 119, 558-560 (verified) and Phys. Rev. 30, 705-740 (1927) (verified); G. P. Thomson and A. Reid, Nature 119, 890 (1927) (verified); Heisenberg, Z. Phys. 43, 172-198 (1927) (verified); Kennard, Z. Phys. 44, 326-352 (1927) (verified) | Classical: scattering without peaks; λ = h/√(2mE), peak at 54 V and 50° | The peak angle | Waves |
| 8 | Schrödinger and Born | Schrödinger, Ann. Phys. 79, 361 and 489; 80, 437; 81, 109 (1926) (verified); Born, Z. Phys. 37, 863-867 (1926) (verified; the proof note to be read on the original) | Bohr-Sommerfeld (flat orbits, L = ħ in the ground state) against L = 0 | Positions beyond the Bohr radius | Atom |
| 9 | Anderson | Anderson, Science 76, 238-239 (1932) (verified) and Phys. Rev. 43, 491-494 (1933) (verified); Blackett-Occhialini, Proc. R. Soc. A 139, 699-726 (1933) (verified). Dirac cited: Proc. R. Soc. A 117, 610 (1928), 126, 360 (1930), 133, 60 (1931) (verified) | Proton or electron? Radius r = p/eB, lead plate, ionization | Track curvature in the cloud chamber | Classical |
| 10 | Entanglement | EPR, Phys. Rev. 47, 777-780 (verified); Bell, Physics 1, 195-200 (verified); CHSH, PRL 23, 880-884 (verified); Freedman-Clauser, PRL 28, 938-941 (1972) (verified); Aspect-Dalibard-Roger, PRL 49, 1804-1807 (verified); Hensen et al., Nature 526, 682-686 (2015) (verified); Giustina et al. and Shalm et al., PRL 115, 250401 and 250402 (2015) (verified) | Local \|S\| ≤ 2 against quantum mechanics 2√2 | The value of S | Qubit |
| 11 | One quantum at a time | Taylor, Proc. Camb. Phil. Soc. 15, 114-115 (1909) (verified; does not prove single photons, see below); Jönsson, Z. Phys. 161, 454-474 (1961) (verified); Merli-Missiroli-Pozzi, Am. J. Phys. 44, 306 (1976) (verified); Grangier-Roger-Aspect, Europhys. Lett. 1, 173-179 (1986) (verified); Tonomura et al., Am. J. Phys. 57, 117-120 (1989) (verified; biprism, not two slits); Englert, PRL 77, 2154 (1996) and Jaeger-Shimony-Vaidman, PRA 51, 54 (1995) (verified) | Visibility against which-path information, V² + D² ≤ 1 | Fringe contrast | Qubit (Mach-Zehnder); waves for the biprism |

Other sources: Pauli, Z. Phys. 31, 765-783 (1925) (verified); Uhlenbeck-Goudsmit, Naturwiss. 13, 953-954 (1925)
(verified); Ozawa, PRA 67, 042105 (2003) (verified); Erhart et al., Nat. Phys. 8, 185 (2012) (verified);
Busch-Lahti-Werner, PRL 111, 160405 (2013) (verified); Ehrenfest, Ann. Phys. 36, 91-118 (1911) (verified).

### Content corrections found during verification

- Chapter 3: "one alpha in 8000 comes back" holds for the **platinum reflector** of 1909, not for the gold foil
  beyond 90°.
- Chapter 4: Rydberg published in 1890. Franck and Hertz titled their paper "ionization voltage": the reading as a
  jump between levels came later.
- Chapter 5: Stern 1921 (the proposal) added. The two articles in vol. 9 are distinct.
- Chapter 9: Dirac's prediction of the anti-electron is from **1931**, not 1928; in 1930 Dirac thought the holes
  were protons.
- Chapter 10: S = 2.697 ± 0.015 is Aspect, Grangier and Roger, PRL 49, 91 (July 1982), with **static**
  polarizers; the switching experiment (PRL 49, 1804, December) tests a different inequality (−1 ≤ S ≤ 0, 5
  standard deviations). Bell 1964 is not |S| ≤ 2: that form is CHSH 1969. Freedman and Clauser 1972 measure
  δ = 0.050 ± 0.008, not S. Of the 2015 tests only Delft gives an S (2.42 ± 0.20).
- Chapter 11: Taylor used attenuated thermal light and **does not demonstrate** single-photon interference
  (classical statistics): the true single photon is Grangier, Roger and Aspect 1986. Tonomura (and before him
  Merli, Missiroli and Pozzi in Bologna) used an electrostatic biprism, not two slits; the single-electron first
  belongs to Bologna.
- K = hν − W is the **maximum** energy.

### Decisions on the chapter list

| Proposal | Verdict | Reason |
|---|---|---|
| Add Compton 1923 | **Yes, own chapter** | The moment the photon becomes credible: in 1916 Millikan confirmed the formula but called the hypothesis "reckless"; Bohr resisted until 1925 (BKS), refuted by the coincidences of Bothe-Geiger and Compton-Simon. An experiment to assemble (X-rays, target, angle) and a sharp prediction Δλ = (h/mc)(1 − cos θ) against Δλ = 0. Placed between Stern-Gerlach and de Broglie, in chronological order. |
| Pauli 1925 with chapter 5 | **Yes, as an epilogue, not a chapter** | Exclusion and spin are theory, with no experiment to assemble. Spin closes the open problem of Stern-Gerlach; exclusion returns in the Schrödinger chapter, when orbitals fill. |
| Heisenberg 1927 without the microscope as disturbance | **Yes, inside matter waves** | The microscope is a thought experiment whose "measurement disturbs" reading is forbidden here. Kennard's σx·σp ≥ ħ/2 is played as a property of the state: a narrower single slit, a wider pattern. The microscope appears only in "how it went" as Heisenberg's reasoning, criticised by Bohr in 1927 and reformulated by Ozawa 2003 (researcher depth). |
| No quantum computers in chapter 11 | **Yes** | Not a discovery to relive with an experiment of the time. At most a non-playable "where we are today" epilogue page, outside the chapters. |
| Anderson's chapter, Dirac cited | **Yes** | The experiment is Anderson's, who did not cite Dirac in 1932. Dirac enters as an anecdote and as a hypothesis in play from 1931 (anti-electron), with his 1930 mistake (protons). Blackett and Occhialini in the conclusion: pairs and the link with Dirac. |

### Chapter 1 historical steps (#507)

The player retraces the sequence below in order. Values are computed by `src/engine/radiation.js`; each step is
in `data/chapters/ch01.json` (`steps`). "Reconstruction" means the account is ours and the settings are chosen to
match the published conclusion, not copied from a table.

| # | When, who | Experiment or argument | Observation | Conclusion of the time | Source | Grade |
|---|---|---|---|---|---|---|
| 1 | 1897, Paschen, Hannover | black body at 2 µm, 200-1400 °C | follows Wien's law | Wien's law holds | Rubens & Kurlbaum, ApJ 14, 335-348 (1901), p. 335 | reconstruction |
| 2 | 1899-1900, Lummer and Pringsheim, Reichsanstalt | the player picks 1.2, 12.3 or 17.9 µm | holds at 1.2 µm, deviates at 12.3 and 17.9 µm | Wien fails at long waves; no replacement yet | same, p. 336 | reconstruction |
| 3 | 1900, Rubens and Kurlbaum, Reichsanstalt | residual rays of rock salt, 51.2 µm, -188 to 1474 °C | signal grows almost linearly with T | Wien's law fails | same, pp. 339-348, Table II | documented |
| 4 | 1900, Rayleigh's note read by Rubens | signal proportional to T at long waves (line only; not the 1905 form) | the line follows 51.2 µm, misses 2 µm | holds only at long waves | same, p. 336 (Rayleigh, Phil. Mag. 49, 539, 1900) and p. 348 | reconstruction |
| 5 | 19 October 1900, Planck | interpolation between Wien and Rayleigh | holds on all three series | a formula that works, reason unknown | same, pp. 346-348; Planck, Verh. DPG 2, 202-204 (1900) | documented |

### Chapter 2 historical steps (#519)

Values come from `src/engine/photoelectric.js`; the steps are in `data/chapters/ch02.json` (`steps`). The full
sequence with its sources is in draft pull request #510 (`docs/history-steps/ch02.md`). Ladenburg, Ioffe, Hughes,
Richardson and Compton are known only through Millikan 1916, pp. 357-361.

| # | When, who | Act | Experiment or argument | Outcome | Source | Grade |
|---|---|---|---|---|---|---|
| 1 | 1887, Hertz, Karlsruhe | scene | spark B in a box; walls and plates | ultraviolet of spark A; glass blocks, quartz passes | Ann. Phys. 31, 983-1000 | documented |
| 2 | Dec 1887, Hallwachs, Leipzig | scene | zinc plate on an electroscope, both signs | only the negative plate discharges | Ann. Phys. 33, 301-312 | documented |
| 3 | 1902, Lenard | bet, energy proportional to intensity | intensity 1, 10, 70 | stopping voltage flat (under 1%); fails | Ann. Phys. 8, 166-170 | reconstruction |
| 4 | 1905, Einstein, Bern | scene | one quantum to one electron; straight line in frequency | no test yet | Ann. Phys. 17, sec. 8 | documented |
| 5 | 1907, Ladenburg | bet, best curve with velocity proportional to frequency | five lines 200-260 nm, error 0.05 V | holds within two standard deviations | Millikan 1916, pp. 357-361 | reconstruction |
| 6 | 1907, Ioffe | overlay, Einstein's line | same points | holds too: undecided | same | reconstruction |
| 7 | 1916, Millikan, Chicago | bench | red at full intensity, faint violet, on lithium | no electrons with red; violet at once | Phys. Rev. 7, 355-388 | documented |
| 8 | 1916, Millikan | bet, best curve of Ladenburg's form | six lines 436-240 nm on lithium, error 0.02 V | misses by up to 0.12 V; fails | same, pp. 364, 375-383 | documented |
| 9 | 1916, Millikan | overlay, Einstein's line | same points | holds; h to about 0.5% (today layer) | same, pp. 383-388 | documented |

Corrections to earlier text: Lenard's stopping voltage changed by under 1 per cent over a factor 70 (p. 167), not
5; the charging time is the classical expectation Millikan computes and rejects (p. 385), not a published rival;
Millikan wrote that he expected otherwise, not that he set out to disprove Einstein.

## Anecdotes per chapter

Grade: **documented** (article, letter, notebook, minutes), **recalled** (by the protagonist or a witness, years
later), **legend** (no traceable source). Recalled anecdotes are presented as such in the game ("Stern
recalls...").

### 1. Planck
- Kurlbaum presented the far-infrared measurements to the German Physical Society on **19 October 1900**, in the
  same session where Planck proposed his formula. Source: Verh. DPG 2 and catalogues of the Rubens-Kurlbaum memoir.
  **Documented.**
- On 7 October 1900 Rubens and his wife visit the Plancks; Rubens tells him that at long wavelengths intensity
  grows with temperature; that evening Planck finds the formula and sends it to Rubens on a postcard. Source:
  Pais, "Subtle is the Lord" (1982), based on Hettner, Naturwiss. 10, 1033 (1922), not read. Versions differ on
  the detail (visit or dinner). **Recalled.**
- Planck called his introduction of energy elements "an act of despair", but in a letter to R. W. Wood of
  **7 October 1931**, thirty years later (AIP archives, cited by M. Klein). **Recalled** (by the protagonist,
  dated document).

### 2. Einstein and Millikan
- Writing to his friend Habicht in May 1905, Einstein called the light-quanta paper "very revolutionary": the only
  one of that year's papers he described this way (not relativity). Source: Collected Papers, via Stuewer, Acta
  Phys. Pol. B 37 (2006). **Documented.**
- Millikan confirmed Einstein's formula and in the same 1916 article called the quantum hypothesis "bold, not to
  say reckless". In 1950, in his autobiography, he wrote that he had proved the photon. Source: Phys. Rev. 7, 355;
  autobiography via Stuewer. 1916 **documented**, 1950 **recalled**: the contrast is the anecdote.
- Einstein's Nobel is the 1921 prize, awarded in 1922, "especially for his discovery of the law of the
  photoelectric effect": not for relativity. Source: official citation. **Documented.**

### 3. Rutherford
- The famous "one in 8000" does not come from the gold foil: it is a **platinum reflector** sending back about one
  alpha particle in 8000 (Geiger and Marsden 1909). **Documented.**
- "It was as if you fired a 15-inch shell at a piece of tissue paper and it came back and hit you." Rutherford
  said it in a Cambridge lecture in 1936, published in 1938, twenty-seven years later; the words vary between
  versions. **Recalled.**
- Alpha particles were counted by eye: flashes on a zinc sulphide screen, through a microscope, in the dark
  (Geiger and Marsden 1913, from 5° to 150°). Method **documented**; the details on dark adaptation of the eyes
  are to verify.

### 4. Bohr
- Balmer found his formula at almost sixty, teaching at a girls' school in Basel, starting from four lines measured
  by Ångström. Source: Dictionary of Scientific Biography. **Documented** (to reread on the DSB entry).
- Stern and von Laue swore, shortly after Bohr's model came out in 1913: "If this nonsense of Bohr should prove to
  be right, we will quit physics". Source: Friedrich and Herschbach, Physics Today 56(12), 53 (2003). **Recalled.**
  In 1922 Gerlach's telegram will read "Bohr is right after all".
- Franck and Hertz measured the 4.9 V jumps in mercury and called them "ionization voltage": they confirmed Bohr
  without knowing it. Source: the article's title, Verh. DPG 16, 457. **Documented.**

### 5. Stern and Gerlach
- The cigar: the silver trace was invisible; Stern, who on an assistant's salary could afford only cheap cigars
  rich in sulphur, breathed on it and the silver turned into black silver sulphide. Source: Stern's account
  reported by Friedrich and Herschbach, who redid it in 2003 and it works. **Recalled** (reproduced
  experimentally). Used as an account, not as a fact.
- The experiment was saved by a cheque: Born wrote to Henry Goldman, one of the founders of Goldman Sachs, who sent
  a few hundred dollars during the German inflation. Source: Born's autobiography, via Friedrich and Herschbach.
  **Recalled.**
- Stern and Gerlach had decided to stop; a railway strike kept Gerlach in the lab, he went over everything,
  improved the alignment and got two traces. Telegram to Stern: "Bohr is right after all". Postcard to Bohr with
  the photo: "We congratulate you on the confirmation of your theory". Source: Friedrich and Herschbach; the
  postcard is preserved (AIP). Strike **recalled**, postcard **documented**.

### 6. Compton
- Bohr, Kramers and Slater (1924) kept energy and momentum only on average; the coincidences of Bothe and Geiger
  (electron and scattered quantum at the same instant) and of Compton and Simon (the direction, collision by
  collision) showed conservation in the single event (1925), and BKS fell. Sources: Phil. Mag. 47, 785; Z. Phys.
  32, 639; Phys. Rev. 26, 289. **Documented** (BKS and Bothe-Geiger through Compton and Simon: the originals are
  still to be read).
- Debye reached the same formula independently in Zurich: signed 10 March 1923, printed in April, before Compton's
  May paper (sent 13 December 1922). Source: Phys. Z. 24, 161-166 (1923); Phys. Rev. 21, 502. **Documented.**
- Duane at Harvard did not find the shift (1923) and proposed a tertiary radiation; with Allison he found it at the
  end of 1924. The public "debate" at the APS Christmas 1923 meeting is **recalled** by Allison (1965). There was
  no "Toronto, December 1924" meeting: the British Association met in Toronto in summer 1924.
- No text may say that Compton rotated the detector: in Phys. Rev. 22, 410 (fig. 1) slits and spectrometer stay
  fixed.

### 7. Matter waves
- Davisson and Germer were not looking for waves: the tube broke, the nickel target oxidised, was annealed and
  became a few large crystals. The lab notebook says **5 February 1925**, the article says April 1925. Source:
  Gehrenbeck, Physics Today 31(1), 34 (1978), with the notebook page; Phys. Rev. 30, 705. **Documented** (with the
  date discrepancy).
- Summer 1926: Davisson goes to Oxford for a "second honeymoon" (letter to his wife) and at the meeting hears Born
  cite **his own 1923 curves** as evidence of de Broglie's waves. He spends the return voyage studying
  Schrödinger. Source: Gehrenbeck 1978, from Davisson's letters. **Documented.**
- Father and son: J. J. Thomson won the 1906 Nobel for the electron as a particle, G. P. Thomson the 1937 Nobel for
  the electron diffracting as a wave. Germer and Reid were left out; Reid died in a motorcycle accident soon after.
  Nobels **documented**; Reid from Gehrenbeck.

### 8. Schrödinger and Born
- The probability rule, the most cited sentence of quantum mechanics, enters in a note added in proof to Born's
  1926 article: in the text the wave function determines the probability, in the note the probability is
  proportional to its square. Born writes of collisions; the probability density of position is Pauli's (October
  1926, Z. Phys. 41, 83). Source: Z. Phys. 37, 863. **Documented**, read in translation only: paraphrased, never
  quoted word for word until read on the original.
- Schrödinger works on the equation during the 1925 Christmas holidays in Arosa; on 27 December he writes to Wien
  that he is optimistic about the hydrogen atom, and wants more mathematics. Source: DSB and arXiv:2601.05337,
  fragments. The letter's existence **documented**, its text **to verify**.
- The 1935 cat is a criticism, not an illustration: Schrödinger invents it to show how absurd it is to extend
  superposition to the macroscopic world, in the same article where he coins "Verschränkung", entanglement.
  Source: Naturwiss. 23, 807 (1935). **Documented.** (Bridge to chapter 10.)

### 9. Anderson
- Dirac was wrong before he was right: in 1930 he thought the holes in his sea of electrons were protons; only in
  1931 did he write of "a new kind of particle, unknown to experimental physics, having the same mass and opposite
  charge to an electron. We may call such a particle an anti-electron". Sources: Proc. R. Soc. A 126, 360 and
  133, 60 (passage read). **Documented.**
- The photo of 2 August 1932: it enters at 63 million volts, crosses 6 mm of lead, exits at 23. After the plate it
  curves more, so it was going that way and the charge is positive. Source: caption in Phys. Rev. 43, 492.
  **Documented.**
- The name: "These particles will be called positrons" is in the abstract of the 1933 article, signed by the
  Editor (p. 491); in the text Anderson contracts "positive electron" to "positron" and for symmetry proposes
  "negatron" for the electron (p. 493). The first stuck, the second did not. Source: Phys. Rev. 43, 491-494.
  **Documented.**

### 10. Entanglement
- The news came out before the article: the New York Times of 4 May 1935 ran "Einstein Attacks Quantum Theory";
  the article appeared on 15 May. Einstein disapproved of the leak. Source: IAS, Stanford Encyclopedia.
  **Documented.**
- Einstein was not happy with the article: on 19 June 1935 he wrote to Schrödinger that Podolsky had written it
  "for reasons of language" and that the essential point had been smothered by erudition. Source: letter, via Fine
  and SEP. **Documented.**
- Bell's article appeared in a journal that lived only a few years and got fewer than a dozen citations in its
  first six years; fifty-eight years later, the 2022 Nobel to Aspect, Clauser and Zeilinger. Source: APS News 2022,
  CERN. **Documented.**

### 11. One quantum at a time
- The 1909 experiment was J. J. Thomson's suggestion to the young Taylor: the shadow of a needle photographed with
  a flame dimmed by smoked glass, with very long exposures (about three months according to various
  reconstructions, 400 hours according to the Cambridge University Library caption). Source: Proc. Camb. Phil.
  Soc. 15, 114. Experiment **documented**, duration **to verify**.
- In Bologna in 1974 Merli, Missiroli and Pozzi sent electrons one at a time and filmed the pattern forming; the CNR
  made it into a 14-minute film awarded in Brussels. Tonomura redid it in 1989 and got the fame. Source: Am. J.
  Phys. 44, 306; CNR Bologna page. **Documented.**
- Neither used two slits: they used a biprism, a charged wire that splits the electron's wave in two. Source: Am.
  J. Phys. 57, 117. **Documented.**

## The player's role per chapter

The player is a junior collaborator of the people of each chapter except chapter 8 (#364 D, #385): a student, an assistant, a
technician, a visitor. The role helps, measures and watches. It never makes the discovery, never suggests the
idea, and does not change the physics or the hypotheses offered: the cards, the engines and the predictions are
the same whoever the player is. Every line a person says to the player is reconstructed (dashed border) unless it
carries a source (solid border). Under each paragraph, **checked** means read in this session (#385),
**chapter data** means a source already cited in this file or in `data/chapters/chNN.json`.

### 1. Planck, 1900
The player is a young assistant in the optical laboratory of the Physikalisch-Technische Reichsanstalt in Berlin
(Charlottenburg) in October 1900, helping Rubens and Kurlbaum read the far-infrared intensities (the PTR as their place in 1900 is checked for
Rubens; for Kurlbaum his post there from 1891). Rubens and
Kurlbaum talk on the bench and in "Nature answers"; Planck, at the University of Berlin, appears on the
hypotheses screen only through his formula of 19 October, as presented to the German Physical Society. The
player hears of it; the formula is Planck's.
- Checked: Rubens did his 1900 black-body measurements at the PTR (Wikipedia, Heinrich Rubens); Kurlbaum worked
  in the PTR optical laboratory from 1891 (Wikipedia, Ferdinand Kurlbaum).
- Chapter data: Rubens-Kurlbaum 1900 and Planck, Verh. DPG 2 (19 October). The visit of 7 October is recalled.

### 2. Einstein and Millikan, 1914-1916
The player is a graduate student in Millikan's laboratory at the Ryerson Physical Laboratory, University of
Chicago, while the photoelectric measurements of the 1916 paper are taken. Millikan talks on the bench and in
"Nature answers", sceptical of the light quantum as he wrote in 1916. Einstein (Bern, 1905) never meets the
player: his hypothesis is a paper the player reads on the hypotheses screen.
- Checked: affiliation "Ryerson Physical Laboratory, University of Chicago" of Phys. Rev. 7, 355 (APS abstract
  page); Millikan professor at Chicago from 1910, to Caltech in 1921 (Wikipedia, Robert Andrews Millikan).
- Chapter data: Einstein 1905; Millikan's "bold, not to say reckless" (1916).

### 3. Rutherford, 1909-1913
The player is a student in Rutherford's laboratory at the Victoria University of Manchester, a fellow of the
undergraduate Marsden, helping Geiger count scintillations in the dark. Geiger talks on the bench (the existing
"Ask Geiger" help) and on the hypotheses screen (prototype #370); Rutherford appears through his 1936
recollection in a solid box. The large-angle question is Rutherford's answer to Geiger, the counts are Geiger and
Marsden's, the 1911 theory is Rutherford's: the player only counts beside them, up to 1912. The 1913
confirmation is Geiger and Marsden's paper, reported in "How it went", not played as a scene.
- Checked: Rutherford Langworthy Professor at Manchester 1907-1919 (Wikipedia, Ernest Rutherford); Marsden a
  20-year-old student in 1909, to Wellington in 1915 (Wikipedia, Ernest Marsden); Geiger in Manchester from
  1907, to the PTR in Charlottenburg in 1912 (Wikipedia, Hans Geiger).
- Checked (#62): Geiger at Manchester 1906-1912 by the NDB (1907 by Wikipedia), then head of the radioactivity
  laboratory of the PTR in Charlottenburg in 1912 (Fünfer, Neue Deutsche Biographie 6, 141, 1964), so the scene
  stays before his departure.
- To verify: when the 1913 counts were taken; Phil. Mag. 25, 604 (1913) gives no affiliation or received date,
  only Rutherford's radium emanation (p. 623).

### 4. Bohr, 1913-1914
The spectra were measured elsewhere (Ångström's lines, as Balmer quotes them) and the Franck-Hertz curve in
Berlin, so no laboratory scene is invented. The player is a student at the University of Copenhagen in 1913,
where Bohr is a docent, working through the published wavelengths. Bohr talks on the
hypotheses screen and in "How it went", always as the author of the model, never as an experimenter. On the
bench the player reads the published lines; Franck and Hertz are cited from their 1914 papers, with their own
reading (ionization) stated, and do not talk.
- Checked: Bohr Privatdocent at Copenhagen from 1912, docent approved in July 1913, reader in Manchester from
  October 1914 (Wikipedia, Niels Bohr).
- Chapter data: Balmer 1885 with Ångström's values; Franck-Hertz, Verh. DPG 16 (1914).
- Checked (#62): Bohr lectured as privatdocent on the mechanical foundations of thermodynamics (16 October to
  18 December 1912), and from the docentship of 16 July 1913 taught physics to medical students (Pais, Niels
  Bohr's Times, 1991, pp. 135 and 163); no source has him teaching atomic spectra. The role stays a student
  reading the published data, not a pupil of a named course.

### 5. Stern and Gerlach, 1922
The player is a student assistant in Frankfurt in February 1922, beside Gerlach, who runs the apparatus at the
Physikalischer Verein. Stern is already professor in Rostock: he talks only through letters and Gerlach's
telegram ("Bohr is right after all"), never in the room. The railway strike, the realignment and the two traces
are Gerlach's; the idea of the experiment is Stern's (1921). The player watches and hands tools.
- Checked: experiment in February 1922 at the Physikalischer Verein, Frankfurt (Wikipedia, Otto Stern);
  Gerlach professor at Frankfurt from 1921, the experiment carried out by Gerlach alone, Stern having left for
  Rostock in 1921 (Wikipedia, Walther Gerlach, citing Gentner).
- Chapter data: Friedrich and Herschbach, Physics Today 56(12), 53 (2003); Stern, Z. Phys. 7, 249 (1921).

### 6. Compton, 1922
The player is a graduate student in Compton's department at Washington University in St Louis in 1922,
reading the spectrometer at the angles Compton chose; slits and spectrometer stay fixed, as in his figure.
Compton talks on the bench and the hypotheses screen. Debye (Zurich) and Duane (Harvard) never meet the
player: they appear as papers in "How it went".
- Checked: Compton Wayman Crow Professor and head of physics at Washington University in St Louis from 1920,
  the 1922 finding made there (Wikipedia, Arthur Compton).
- Chapter data: Compton, Phys. Rev. 21, 483 (1923); Debye, Phys. Z. 24, 161; Clark-Duane 1923.

### 7. Matter waves, 1926-1927
The player is a junior assistant at Bell Telephone Laboratories in New York in 1927, beside Germer, himself a
laboratory assistant then, and Davisson. Davisson and Germer talk on the bench and in "Nature answers"; the
peak is theirs. De Broglie's idea reaches the player as the 1924 thesis on the hypotheses screen; G. P.
Thomson (Aberdeen) and Kennard appear only as papers.
- Checked: affiliation "Bell Telephone Laboratories, Inc., New York, N.Y." of Phys. Rev. 30, 705 (APS abstract
  page); experiment 1923-1927 at Western Electric, later Bell Labs (Wikipedia, Davisson-Germer experiment);
  Germer at Bell Labs from 1919, a lab assistant during the experiment (Wikipedia, Lester Germer).
- Chapter data: Gehrenbeck, Physics Today 31(1), 34 (1978).

### 8. Schrödinger and Born, an ideal modern experiment
No laboratory of 1926 measured positions in the hydrogen atom, so this chapter stays outside the collaborator
scheme: there is no historical scene and no historical role. The player is a student today who runs the ideal measurement the game computes, one atom per point. Schrödinger (Zurich) and
Born (Göttingen) do not talk to the player; they appear only through their 1926 papers on the hypotheses screen
and in "How it went", paraphrased as the anecdotes say, with Pauli's density of position credited to Pauli.
- Chapter data: Schrödinger, Ann. Phys. 79-81 (1926); Born, Z. Phys. 37, 863 (1926); Pauli, Z. Phys. 41, 83.

### 9. Anderson, 1932
The player is a graduate student helping with the cloud-chamber photographs at the California Institute of
Technology in Pasadena in 1932, in the group Millikan directs. Anderson talks on the bench and in "Nature
answers": the reading of the 2 August photograph is his. Dirac never meets the player: his 1931 prediction is a
paper, and Anderson's 1933 article is cited as written.
- Checked: Anderson research fellow at Caltech from 1930 under Millikan, professor from 1933 (Wikipedia, Carl
  David Anderson).
- Chapter data: Anderson, Science 76, 238 (1932) and Phys. Rev. 43, 491 (1933); Dirac 1931.

### 10. Entanglement, 1981-1982
The player is a student intern in Aspect's group at the Institut d'Optique in Orsay, in the static-polarizer
run that gives S (Aspect, Grangier and Roger, PRL 49, 91, July 1982), beside the research engineer Roger and the
student Grangier. Aspect talks on the bench and in "Nature answers"; the value of S is theirs. EPR (1935), Bell
(1964) and CHSH (1969) are papers on the hypotheses screen; Freedman and Clauser (1972) and the switching run
with Dalibard and Roger (December 1982, a different inequality) appear only in "How it went".
- Checked: experiments at the Institut d'Optique, Orsay, 1980-1982, Roger on every round, Grangier on the
  first two, Dalibard on the 1982 one (Wikipedia, Aspect's experiment).
- Chapter data: Aspect-Grangier-Roger, PRL 49, 91 (1982); Aspect-Dalibard-Roger, PRL 49, 1804 (1982).

### 11. One quantum at a time, 1986
For light the player is a student at the Institut d'Optique in Orsay in 1986, beside Grangier and Roger. Grangier
talks on the bench and in "Nature answers"; the photon source and the anticorrelation are theirs with Aspect.
Taylor (Cambridge, 1909) and Merli, Missiroli and Pozzi (Bologna, 1974) appear only through their papers and the
CNR film in "How it went": those two scenes are seen from outside, with no role for the player.
- Checked: affiliations of Europhys. Lett. 1, 173 (IOP abstract page): Grangier and Roger at the Institut
  d'Optique, Orsay; Aspect at the Institut d'Optique too, and also at the Collège de France and the ENS, Paris.
- Chapter data: Taylor 1909; Merli-Missiroli-Pozzi, Am. J. Phys. 44, 306, and the CNR Bologna page.
- Checked (#62): Europhys. Lett. 1, 173 was received on 11 November 1985, so the measurements are from 1985
  or earlier.
- To verify: whether Aspect was in the Orsay laboratory during those measurements; until then he does not talk
  on the bench.

## Legends not to use

- Davisson and Germer "to verify de Broglie": false. It was a 1925 accident. In Oxford in 1926 Davisson did not
  meet de Broglie; he heard Born cite his curves as evidence of de Broglie's waves.
- Planck "solving the ultraviolet catastrophe": he started from Rubens' data, and the name of the catastrophe is
  Ehrenfest's (1911).
- "Spooky action at a distance" as EPR: it is from 1947 (letter to Born of 3 March), not EPR. Date to check on the
  edition of the correspondence.
- Stern-Gerlach as "the discovery of spin": in 1922 there was no spin.
- Aspect as the first test of Bell: Freedman and Clauser came first, in 1972.
- Taylor 1909 as "single-photon interference": no, see above.
- Dirac "predicting the positron in 1928": no, 1931.
- Bell publishing in "Physics" because the journal paid authors, or similar: no source found.

A legend may enter only as a declared legend ("It is often said that... In fact..."), which is itself an anecdote.

## Physics risks in the design

**Chapter 11, the path marker.** The marker is the photon's polarization, nobody looking. It is a plate rotating
the polarization in one arm by an angle φ. The path is not touched: only an internal state changes.
V = |cos φ|, D = |sin φ|, so V² + D² = 1 for pure states. A continuous slider, not a switch: at 45° visibility
0.71, at 90° zero.
- The right sentence: "the fringes vanish because the which-path information is now written in the photon
  itself", not "because someone looks" and not "because the photon is hit". No eyes, no characters, no "hit" sound
  or graphic.
- A Mach-Zehnder gives no fringes on a screen: it gives counts in two detectors that change with the phase.
  Fringes on a screen need the waves engine with an internal degree of freedom; otherwise the screen is a drawing,
  not a computation.
- Quantum eraser only at researcher depth, with the rule: the total pattern stays without fringes; fringes return
  only in subsets selected afterwards. Never presented as "erasing the past".

**Chapter 1, what an event is.** One event = one measurement point as Rubens and Kurlbaum took it. "One photon at
a time" would be true but anachronistic and would teach that Planck quantized light (it was Einstein, 1905).
- Rubens and Kurlbaum measured at a fixed wavelength (a residual-ray band in the far infrared) **changing the
  temperature**: their natural graph is intensity against temperature, and the decisive datum is the straight line
  (∝ T) where Wien predicts saturation. Each new temperature, a new point. The whole spectrum point by point is
  closer to Lummer and Pringsheim (near infrared, 1899-1900): if used, say so.
- Each point carries the thermopile error (measurement noise), not photon-counting noise. Rubens and Kurlbaum used
  a thermopile with a galvanometer, not a bolometer; the signal is proportional to the difference between the black
  body and the thermopile at 20 °C, and their graphs normalise the curves at 1000 °C (ApJ 14, 335, read).
- The Rayleigh-Jeans curve rising to infinity is today's comparison: in 1900 Rayleigh had an exponential factor,
  the divergent form is Jeans 1905 and the name "catastrophe" Ehrenfest 1911. In game: "as we would see it today",
  not "as Planck saw it".

**Chapter 4, the orbits.**
- A tap on a line first shows the **level ladder** E_n = −13.6 eV/n²: these values and the line positions are
  still right today (up to fine structure). Circular orbits come after, labelled "Bohr model, 1913".
- The open problem at the end names what the model does not explain: line intensities, many-electron atoms. The
  angular momentum ħ in the ground state, which is zero (chapter 8), is told "seen from today": in 1913 it was not
  an open problem.
- In the visible the Balmer lines are four (656, 486, 434, 410 nm); the photographic plate records others in the
  near ultraviolet. Never "only four lines" without "in the visible".

**The open problem after Stern-Gerlach**, with the eyes of 1922: why the central beam is missing (m = 0 excluded by
hand) and why the Zeeman effect is anomalous. In 1922 silver was believed to have an orbital moment of one
magneton: that it has none is information from 1925-1927.
