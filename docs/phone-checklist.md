# Phone checklist

Run before each release, on emulated phones first and on real ones before v1.0. Emulation is Playwright (Pixel 7 on Chromium, iPhone 13 on WebKit, and for a low-end Android `Moto G4` at 360×640 with CPU 6x) with the SwiftShader flags; "slow phone" adds CDP CPU throttling 4x and the DevTools "Fast 3G" network (562.5 ms latency, 1.44 Mbit/s down). Every run: Italian and English, light and dark theme, on the build that Pages serves.

## Checklist

| Item | How | Automated |
|---|---|---|
| First start: home, depth choice, first stage, bench, lab | screenshots of each screen, it/en, light/dark, looked at one by one | no (lead and designer) |
| App in background and back | progress saved on hide, no frame drawn while hidden, redraw on return | `tests/e2e/background.spec.js` (simulated hide) |
| Screen off | page frozen and resumed (CDP `Page.setWebLifecycleState`), same stage | no (lead script) |
| Tab closed and reopened | home says Resume, the chapter reopens at the same stage with the same bench | `tests/e2e/resume.spec.js`, `notebook-resume.spec.js` |
| Audio unlock | no `AudioContext` before the first tap, one running context after it | `tests/e2e/audio-unlock.spec.js` |
| Button above the bottom bar | with a 34 px bottom safe area the action buttons move up by it | `tests/e2e/safe-area.spec.js` (Chromium only) |
| Lost WebGL context | lose and restore, the next frame is drawn | `tests/e2e/renderer.spec.js` |
| Back button | Back from the chapter returns home | `tests/e2e/back.spec.js` |
| Start time | first useful content and 3D ready, empty and full cache, normal and slow phone | no (lead script, numbers in the release issue) |
| Every chapter end to end on a phone | touch only, 360×640 (`Moto G4`, CPU 6x), 390 and 412 px, text 200 % at 360; main action on screen and not covered, no sideways scroll, no target under 44 px | `tests/e2e/matrix.spec.js` (main action and sideways scroll at verdict, Explore, How it went; on tags); the rest a lead script |
| Frames and memory | frames per second while rotating the lab at 4x CPU; heap over 8 lab open/close | no (lead script) |

Only on a real phone: Safari audio and the silent switch, the real safe area and home bar, the tab killed by the system in the background, `navigator.audioSession`, frames per second on a real GPU.

## First run (12/12/2026, dev a350965, #38)

Start time, median of 6 runs (3 per language and theme), Pages build. "Useful content" is the first paint of the home with the chapter card; "3D ready" is the first frame of the lab with its points, the lab opened as soon as the home appears. The host is a 2-core server under load, so the unthrottled numbers are slower than a real Pixel 7.

| Profile | Cache | Useful content | 3D ready | Transferred |
|---|---|---|---|---|
| Pixel 7 | empty | 2.5 s | 3.0 s | 554 kB |
| Pixel 7 | full | 1.8 s | 2.2 s | 0 (service worker) |
| Slow phone | empty | 11.8 s | 12.4 s | 554 kB |
| Slow phone | full | 3.6 s | 4.2 s | 0 (service worker) |

Split on the slow phone, empty cache: network alone about 7.8 s, CPU alone about 6.1 s; full cache with CPU alone 3.5 to 4.7 s. 124 requests (102 scripts: 96 game modules preloaded by the build, then three.module.js and three.core.js). Threshold (useful content over 3 s or 3D over 6 s on the slow phone): **slow**, on both caches for useful content and on the empty cache for 3D. Decision on three.js weight: #275.

Frames and memory: rotating the lab with 20,000 points at 4x CPU gives 3 to 7 drawn frames per second, but script time is 0.1 s out of 3.6 s (about 4 ms per frame): the limit is SwiftShader drawing in software, not the game. Emulation cannot decide dynamic resolution degrade; it stays deferred to the real-phone check. Heap after 8 lab open/close: 4.74 to 5.00 MB, geometries constant at 1: no growth. `audioSession` stays deferred (the unlock works; the API exists only on Safari).

Results per item: all done. "App in background" is checked with a simulated hide, because a headless page never becomes hidden; the system killing a background tab is the same as "tab closed and reopened". The real hide stays for the real-phone check.

Screenshots and scripts of the lead stay outside the repository.

## Phone run on the new look (15/12/2026, dev 21fc245, #379)

Every chapter played end to end with touch only (taps, one timestamped swipe on each bench): intro, hypotheses,
bench, Nature, verdict, Explore, How it went, notebook, and the end screen after chapter 11. Explorer depth, Italian,
Playwright 1.65.1 in podman (3 CPUs, 4 GB, SwiftShader) on a shared 8-core host.

| Environment | Descriptor | CPU | Chapters |
|---|---|---|---|
| Low-end Android | `Moto G4`, 360×640, DPR 3, Chromium | 6x | 1-11 and end screen |
| Mid Android | 390×844 (Pixel 7 descriptor, viewport overridden), Chromium | 6x | 1-11 and end screen |
| Pixel 7 | `Pixel 7`, 412×915, Chromium | 6x | 1-11 and end screen |
| Low-end Android, text 200 % | `Moto G4`, 360×640 | 6x | 1-6 |

The Moto G4 descriptor with 6x throttling stands for a 3-4 year old mid-range Android (design.md section 6): the
smallest common screen and a CPU several times slower than the host. It cannot stand for its GPU, its thermal
throttling, its browser chrome or its memory pressure.

Result at every stage: no sideways scroll, no target under 44 px, no text out of its box, the main action in view and
not covered, no console error. One fault: the notebook sheet at 360×640 with text at 200 % leaves about four lines of
page (#455). Time from a tap to the next stage: 150-400 ms median, under 2.1 s at worst; a cold home 1.5-2.1 s. The
longest gap between frames was 0.4-1.3 s on the first open of a 3D bench: SwiftShader compiling shaders in software
under 6x, not a phone figure. The matrix walk now checks, at verdict, Explore and How it went of every chapter, that
the main action is on screen and not covered and that the page does not scroll sideways.

Not run this time (moved to #61): 200 % text on chapters 7-11, researcher depth in English with the skipped story, WebKit at 390
and 375 px, light and dark in both languages per width, the start-time table with the fonts in (the 12/12/2026 table stands until #61 repeats it).

## On a real phone (ten minutes, before v1.0)

One iPhone (Safari) and one Android of 3-4 years (Chrome), Pages build, Italian, explorer:

1. Open the link with an empty cache: the home appears within 3 s on mobile data.
2. Chapter 1: tap through to the bench, mount the instruments, turn the bench with a finger: it follows the finger without jumps.
3. Nature: the points arrive smoothly; the phone does not get hot in two minutes.
4. With the ringer off (iPhone silent switch) and on: the sound follows the system.
5. Switch app for a minute and come back: same stage, the 3D redraws.
6. Lock the screen during Nature and unlock: same stage, no error.
7. Set system text to the largest size: the home, a bench and the notebook stay readable, nothing cut, the main button reachable with the thumb.
8. Chapter 5 bench in Schema and 3D: both readable at arm's length.
9. Open the notebook and read a page; close it with the button.
10. On the iPhone, the main button stays above the home bar; on Android, Back returns to the home.
