# Requirements

The author's decisions, translated from Italian. Quotes are verbatim translations; the bullets under each quote
are what follows from it.

## The request (8 December 2026)

> "I want to make a web app for the phone (so as to build a static HTML that everyone can see from their phone,
> both Android and iOS) with an educational game to discover quantum mechanics, but scientifically and
> physically accurate."

- Output: static HTML, no application server. Safari on iOS and Chrome on Android, phone-sized (touch, portrait).
- Educational but physically accurate: every game mechanic is checked against real physics; no metaphor that
  teaches something wrong.
- The author's first HTML prototype (hydrogen orbitals and other explorations) is a starting point to adapt, not
  to copy.

## Repository, languages, audience (8 December 2026)

> "Account CryptoLordHodlerSqvad, [...] yes to Pages and a public repo, two languages, Italian and English for
> now, but let's respect i18n. Target: curious people. I want anyone who understands nothing (or almost nothing)
> of how quantum mechanics works to learn the various things by playing, but real and accurate things,
> historical and physical facts. I want it to be a useful educational project but fun to play 'even when you're
> on the toilet or on the bus', so UX and UI matter."

- Public repository on CryptoLordHodlerSqvad, published on GitHub Pages.
- Italian and English with real i18n: one file per language, keys checked by a test.
- Audience: curious people who know nothing about quantum physics. Content real and accurate, physical and
  historical, with sources. Widened on 13 December to a second audience (below).
- UX and UI matter: stages of a few minutes, one hand, resume where you left off.

## Genre: a historical video game (9 December 2026)

> "I'd like to make an interactive video game."
>
> "I would retrace history through chapters, each with a short introduction, the problem to solve, the options
> there were at the time, the hints of the time, the tools of the time, so that you have to understand the
> context and the thought experiments, choose the elements and experiments among those available, assemble the
> experiment and then see the atom or the component in 3D and be able to change the parameters to see how it
> changes. So as to relive in first person the moments, the reasoning and the historical events."

- Every chapter follows the same loop: introduction, problem, hypotheses and hints, choose and assemble,
  predict, nature answers, explore in 3D, how it went.
- Nature is computed by exact engines; the wrong historical hypotheses are computed with their own formulas only
  to compare them. Orbitals are part of the game (atom engine).

## Three depths (9 December 2026)

> "Obviously it must have several levels of information: explorer (concepts only), enthusiast (concepts and data
> a bit more in depth and technical), researcher (university-level information)."

- Chosen at the start, changeable at any time. Every chapter text exists in three depths and two languages,
  checked by a test.
- Approved on 9 December: the loop stays the same, but the depth also changes the form of the prediction
  (explorer: three drawings; the others: a mark on an axis with units) and the units of the sliders, plus a
  "Tell me more" on every paragraph. Details in [design.md](design.md).

## Interactivity and 3D (9 December 2026)

> "And we must aim a lot at interactivity and 3D models. I want to draw the player into the magic of the
> discoveries and of this strange world."

- 3D is not only in "explore": the bench where the experiment is assembled is 3D, the experiment is seen
  happening one event at a time, and at the end there is the object to explore.

## Anecdotes and details (9 December 2026)

> "The game must also contain nice and curious 'gems' that reveal something more about the experiments or the
> people."
>
> "Details are what make the difference between a game that grips you and one that bores you."

- Anecdotes ("chicche") live in each chapter's data file, spread along the loop and collected in "how it went".
- Fact rules apply: always a source; an anecdote known only from the protagonist's own account is presented as
  such ("Stern recalls..."), not as fact. Legends to avoid are listed in [chapters.md](chapters.md).

## Code rules (9 December 2026)

> "Structure the code well: DRY, KISS, YAGNI, small files easy to manage, functions that do one thing, no useless
> comments in the code, code in English..."

- In the squad rules (`tools/squad/squad.json`) and in [AGENTS.md](../AGENTS.md), together with: one module per
  engine, one data file per chapter, text only in i18n files and never in code.

## Repository organisation (9 December 2026)

> "We must also work well with branches and versions, with issues and milestones, to keep everything well
> organised and tidy."

- Milestone = version. Issues for every piece of work, in a milestone, with fixed labels and acceptance criteria
  written first.
- One branch per issue (`feat/<n>-<slug>`, `fix/<n>-<slug>`), pull request to `dev`.
- `dev` is the default, protected branch. `main` receives only the release pull request from `dev`.
- Intermediate milestones close with a `vX.Y.0-rc.N` tag on `dev`, without deploy. Semantic versions, GitHub
  releases and `CHANGELOG.md`.
- **Publication only at v1.0 without bugs**: no Pages before then.

## Graphics and audiences (13 December 2026)

> "Two audiences, same content: complete beginners who want to understand how quantum physics was born and
> works, and students, teachers and professionals who replay the experiments for passion, revision or fun. A game
> that is pleasant to play, not a lesson."

The owner's brief and the answers to its five open points are in #364. They widen the audience of 8 December
(curious people who know nothing) to a second audience that replays the experiments for passion, revision or
fun.

- **Chapter order.** Explorer: the chronological order is recommended, step by step. Enthusiast and researcher:
  all chapters open.
- **Formulas.** Explorer: never. Enthusiast: on request, inside "Tell me more". Researcher: always visible.
- **Characters.** The historical characters talk to the player, who is their collaborator: they explain reasons,
  ask questions, suggest. The starting model is the existing "Ask" help (Geiger in chapter 3).
- **Poetic licence** on tone (jokes, character, encouragement), never on facts: no wrong physics, no discovery
  credited to someone else, no forbidden metaphor.
- **Two registers.** A dashed border marks a reconstructed line; a solid border marks real words, with source and
  year.
- **Four environments, four styles** (story, laboratory, measurement, notebook), with what stays the same
  everywhere. Details in [design.md](design.md#7-look-four-environments).
- **Screens.** Comfortable on Android and iPhone, about 360 to 430 px wide.
- **Building the experiment.** Two views with a Schematic / 3D switch: a 2D technical schematic and a 3D scene of
  the same bench. The bench opens on the schematic and remembers the last choice. Final goal: every chapter in 2D
  and 3D.
- **Explore** stays in the Plate style (dark), as decided in #361.
- **To confirm on the chapter 3 prototype:** portraits as a sober ink sketch; one exchange per screen.

## Out of scope

- Nuclides, radioactivity and antimatter as free explorations (they stay in the prototype), quantum computers,
  vibration, any server.
