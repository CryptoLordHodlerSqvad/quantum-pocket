# Phone checklist

Run before each release, on emulated phones first and on real ones before v1.0. Emulation is Playwright (Pixel 7 on Chromium, iPhone 13 on WebKit) with the SwiftShader flags; "slow phone" adds CDP CPU throttling 4x and the DevTools "Fast 3G" network (562.5 ms latency, 1.44 Mbit/s down). Every run: Italian and English, light and dark theme, on the build that Pages serves.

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
