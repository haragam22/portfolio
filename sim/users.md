# Simulated users (F5, film site)

One user = one seeded browser journey (Playwright Chromium) against the built site served locally by
`scripts/serve-dist.mjs` with the real `_headers`. Web3Forms is always mocked. Seed 2026.
Run: `npm run build && node sim/run_sim.mjs --users 1000 --concurrency 8`.

Mix: about 70 % typical, 20 % edge, 10 % invalid (user-sim default). Motion is on only for the film
personas (viewer, phone); everyone else browses with reduced motion so the film never moves an
element under a scripted click.

| Persona   | Weight | Journey                                                                                                    | Checks                                                                                                |
| --------- | ------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Recruiter | 18     | `/` → name → a résumé PDF → `/work` or `/about`                                                            | h1 names the owner within 10 s; PDF 200 and starts `%PDF`; six projects or the awards                 |
| Viewer    | 12     | Desktop 1440×810, motion on: `/`, a random chapter, Read the write-up, Esc                                 | Film turns on; card shows the chapter's title; drawer opens; focus returns to Read                    |
| Phone     | 14     | Pixel 7, motion on: Next (plays to DEEPSIGHT) or the chapter list (cuts to a project); open its write-up   | Phone player shown; no sideways overflow; card reaches the target; drawer opens                       |
| Client    | 10     | `/work-with-me`: a valid enquiry (optional phone, timeline; Hindi text sometimes)                          | "Sent" only after the mocked success; payload has name and email                                      |
| Reader    | 8      | `/work` → a written case study                                                                             | Lands on `/work/<id>`; title and a full write-up                                                      |
| Flyer     | 3      | `/fly` → a random world (software WebGL) → Next project → Back to the worlds                               | Size shown; world loads within 120 s; status "Project 1 of 3."; Back returns to the picker            |
| Reduced   | 3      | `/` with reduced motion, scroll                                                                            | Stills shown; no video requested                                                                      |
| Keyboard  | 3      | `/work-with-me`: Tab, skip link, Tab to Name                                                               | First stop is the skip link; Name reachable                                                           |
| No WebGL  | 3      | `/fly` with WebGL 2 unavailable                                                                            | `data-fly="off"`; stills present                                                                      |
| Edge      | 16     | Credits deep link; prompt `open <id>`; unknown paths; a shared `/work` filter URL; any page at 320 px wide | Teams in the credits; navigates; 404 page; filter restored; no sideways overflow                      |
| Invalid   | 10     | Hostile `/work` params (script, 5,000-char query); empty or malformed enquiry; junk prompt; hostile hashes | Nothing executes; defaults restored; invalid enquiry never sent; prompt renders no HTML, stays on `/` |

Every user also checks: no uncaught page error, no console error (except the browser's own line for a
404 the edge persona asked for), no request to another origin except the mocked `api.web3forms.com`.

## Recruitment paths, December 2026

A deterministic rotation of 1,000 fresh Chromium sessions alternates desktop and phone viewports, opening the first-visit or stills path, selected work, résumé PDFs, flagship case studies and internship contact. Six sessions run concurrently against the local production build. The checks cover correct destinations, PDF bytes, page errors, horizontal overflow and unwanted audio requests. The harness does not submit enquiries.
