# Historical steps, chapters 2 to 6 (#507)

The owner's direction (#507): each chapter replays the history. The player assists the people of the time and performs their experiments in order, including the ones that were inconclusive or that supported the older idea. Every text at a step uses only what those people knew at that date, and nothing reveals an outcome before the player has reached it (#506).

This file is research and a plan. It changes no chapter data, i18n or engine. Each chapter has its own file, so that every file stays under the 300-line limit.

How to read the labels:
- "read this session": a source fetched and read while this plan was written, with its URL and page.
- "not read": the fact comes from the chapter data or from memory and still needs a source.
- "reconstruction": a setting the game invents (a value, a scene, a role) where no source gives it.

Engine numbers come from the commands quoted in each chapter file, run on `dev` 8f65277. Every step also has a "First-time player" line (the owner's rule: what a player with no physics terms must already have been told, and what they are likely to misread). A step whose task does not fit in one plain sentence is marked "not playable yet".

| Chapter | Playable steps | Not playable yet / reading only | Engine options missing | File |
|---|---|---|---|---|
| 2 Photoelectric | 5: Hertz 1887, Hallwachs 1888, Lenard 1902, narrow-range years 1907-12, Millikan 1912-16 | Einstein 1905: a card to read, no experiment | transmission data per material and a spark response (Hertz); plate potential (Hallwachs); Lenard's classical energy-with-intensity curve; setting-error / contact-voltage offset | [ch02](history-steps/ch02.md) |
| 3 Atom | 4: Geiger 1908-10, Geiger-Marsden 1909, Rutherford 1911 with Geiger's check, Geiger-Marsden 1913 | Thomson 1904: story only | `thomsonWidth(thickness, A)` and a per-ring histogram; alpha stopping power in metals with a thick-target back-scattering integral (1909, and thick foils in 1913) | [ch03](history-steps/ch03.md) |
| 4 Hydrogen | 4 plus 1 argument: Balmer's 5th line, the classical spiral (argument), Bohr 1913, the Pickering-Fowler lines as He+, the 4.0016 reduced-mass test | none | none in the engine (`Z` and `mu` exist); an He+ data entry and a He mass constant | [ch04](history-steps/ch04.md) |
| 5 Stern-Gerlach | 3: Stern's 1921 argument, the 4 Nov 1921 broadening, the 7-8 Feb 1922 split (two against three beams) | spin, Fraser, Phipps-Taylor 1925-27: epilogue | beam width and speed spread (blurred 1921 plate); an `orientations: 2 or 3` option for the triplet hypothesis | [ch05](history-steps/ch05.md) |
| 6 Compton | 4: Barkla's polarization 1906, gamma-ray softening 1913-21, the 90° shift 1922, three angles 1923; a 5th, Duane's tertiary radiation 1923-24, once its function exists | the large-electron argument (a card); Bothe-Geiger and Compton-Simon 1925 | Thomson angular and polarization intensity; mass absorption against wavelength; `tertiaryWavelength` with K binding energies; per-event recoil and a coincidence model | [ch06](history-steps/ch06.md) |

## Spoilers found in every chapter (#506)

Each chapter file quotes its spoilers with their keys. Three patterns repeat in all five chapters:
- The depth sample, readable on the chapter header, states the outcome.
- The card of the idea that holds describes its outcome, and the prediction choice copies the card.
- The idle and point aids send the player to "the drawing with the same shape".

Notebook pages that name the winner before success:
- ch03 `youngMarsden`, at the bench;
- ch06 `fluorescence`, at read;
- ch06 `duane`, at the first verdict;
- ch02 `card.idea` and ch03 `card.idea`, unlock moment unchecked.

Two titles name the outcome: ch05 "two silver traces" and ch06 "the quantum that bounces".

## For the physics reviewer

The errors and omissions are listed at the end of each chapter file. The main ones:
- ch02: Lenard's "less than 5 per cent" is the change in the count of electrons, not in their speed; the stopping voltage changed by less than 1%. The "charging time" rival is not the 1916 rival. "Set out to disprove" is not in Millikan's words.
- ch03: the 0.87° most probable angle is Geiger 1910. In 1909 the gold also reflected. The "thin layer" is a depth inside thick gold.
- ch04: the prediction asks for the 4th Balmer line, which Ångström had measured; ask for the 5th. Einstein's reaction "via Hevesy" is not verified.
- ch05: the triplet hypothesis and the November 1921 run are missing. The Ask line should be signed "Gerlach and Stern".
- ch06: Duane did not only fail to see the shift; he explained it as tertiary radiation. Texts that tell the player to turn the detector sit against the rule in docs/chapters.md.
