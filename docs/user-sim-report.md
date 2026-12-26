# User simulation report — F5, film site (2026-12-13)

Run: `npm run build && node sim/run_sim.mjs --users 1000 --concurrency 8` (seed 2026). Personas and checks: `sim/users.md`. Local `dist/` with the real `_headers`; Web3Forms mocked. Owner laptop, 8 Chromium browsers at once.

## Rounds

| Round | Passed | Failed | Crashed | What changed after it |
|---|---|---|---|---|
| 1 | 990 | 5 | 5 | Film fix: an act still downloading shows the project's still, card and "Loading Act …" (found here: film users waited 30 s on a black frame; reproduced at 1.5 Mbit/s; `film.spec.ts`). Sim: /fly users run one at a time (5 crashes were click timeouts with 8 browsers rendering WebGL in software; each passed alone). |
| 2 | 996 | 4 | 0 | Phone player: Act I video after page load, other posters on demand (Lighthouse, not the sim; `phone.spec.ts`). |
| 3 (final) | **994** | 6 | 0 | — |

## Final round by persona

| Persona | Users | Failed |
|---|---|---|
| Recruiter | 193 | 0 |
| Edge | 158 | 0 |
| Phone (Pixel 7, chapter player) | 132 | 0 |
| Viewer (desktop film, motion on) | 116 | 6 |
| Invalid / hostile input | 109 | 0 |
| Client (Work with me) | 105 | 0 |
| Reader | 75 | 0 |
| Reduced motion | 32 | 0 |
| Flyer (/fly, software WebGL) | 31 | 0 |
| No WebGL | 30 | 0 |
| Keyboard | 19 | 0 |

Median journey 0.7 s, p95 12.8 s (the film journeys).

## Open cluster: viewer under load (not reproduced alone)

5 × "chapter … never showed its card" within 30 s and 1 × "focus not returned to Read". Every failing user from all three rounds (20 in total) passes when replayed alone (`--only <ids> --concurrency 1`). They occur only while 8 browsers decode and seek video on one CPU, where a seek inside an act already in memory stalls for many seconds. Not counted as a site defect; watch for it in the owner's real-device check (a chapter click that never shows its card).

No security, data or console-error failures in any round: hostile `/work` parameters, prompt input and malformed enquiries never executed, rendered HTML or sent a request.
## Recruitment refinement, 2026-12-25

The local production build passed all 1,000 recruitment sessions with zero failed journeys. The 95th percentile for the browser journey was 2,189 ms at six concurrent sessions. This includes navigation and assertions. It is a local diagnostic, not a field Web Vital. The separate browser suite exercises the film, Fly and freelance flows.
