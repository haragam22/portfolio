# Decisions

## 2026-12-10 — Phase 1 scaffold details

**Decision.**
- **Astro 7** (latest stable) instead of the Astro 5 written in earlier docs. Plus React 19, TypeScript using Astro's `strictest` preset, Vitest 5, Playwright (Chromium), ESLint 10 flat config (`typescript-eslint` strict + astro, with `no-eval`/`no-new-func` errors), and Prettier.
- CI runs ML tests on **Python 3.12**. The local machine has 3.14, and Phase 3 will pin a venv to 3.11/3.12 because torch and sentence-transformers wheels lag new Python releases.
- The CI audit gate is `npm audit --audit-level=high`. There are 4 **moderate** advisories in `css-what` (pulled in via `svgo` → `astro`). They are build-time only and touch only our own SVGs. The only fix is a downgrade to Astro 5. Accepted, and re-check at each phase.
- No `theme-color` meta tag for now: it needs a colour literal outside `tokens.css`. It can come back later, generated from the tokens.

**Why.** Use the current stable framework rather than an outdated one, and keep the audit gate meaningful without blocking on build-only issues.

**Alternatives.**
- Pin Astro 5 to clear the moderate advisories. Rejected: it gives up a major version.
- `--audit-level=moderate`. Rejected: it would block CI permanently on an issue we can't fix.

## 2026-12-10 — Default résumé: GenAI version

**Decision.** The Résumé button opens `resume-genai.pdf`. The ML security version is offered right beside it. The owner asked Claude to pick.

**Why.** The headline leads with building ("I build AI agents"), and most agent and GenAI roles hire for that first. The security side is already shown in the flight (Anchor, HORIZON, Crescendo, the Poison/Defend legs), so reviewers who care about it see it anyway and can grab the ML security PDF in one click.

**Alternatives.** ML security as the default (narrower audience). Picking the version based on which path the visitor took (adds logic for little gain; possible later).

## 2026-12-10 — Deployment: Cloudflare Pages Git integration

**Decision.** Cloudflare Pages builds the site from `github.com/haragam22/portfolio` on every push to `main` and serves it from its global CDN at `haragam.me`. Pull requests get preview URLs. `PUBLIC_WEB3FORMS_KEY` is set as a Pages environment variable.

**Why.**
- The site is fully static, so it needs no running machine. The owner's laptop can be off.
- Free tier: unlimited bandwidth and requests, 500 builds a month.
- `_headers` support for CSP.
- Domain and DNS live in the same dashboard.

**Alternatives.**
- Vercel or Netlify: equivalent for static sites, but their free-tier bandwidth caps are tighter.
- GitHub Pages: no custom headers, so no proper CSP.
- Self-hosting or tunnels from the laptop (as DEEPSIGHT does): requires the laptop to stay on. Rejected.

## 2026-12-10 — Name, headline, flagships, form (owner answers)

**Decision.** (Owner-approved.)
- Site name: **Avyakt** (Sanskrit: the unmanifest, the latent). Domain: `haragam.me`.
- Headline: "I build AI agents. Then I make them hard to break."
- Six flagships, three per side:
  - Build: Karigar, GallaSaathi, White-Box Composer.
  - Break: Crescendo Defence, HORIZON, Anchor.
- Map regions follow the owner's domains: Security & Networks, Legal AI, Builds.
- The private client app is excluded entirely.
- Freelance button: **Work with me**, opening a form delivered by Web3Forms to email.

**Why.**
- These are the owner's strongest and favourite projects.
- Two hackathon wins (Karigar, Anchor) back the headline.
- The client app can't be shown.
- Web3Forms keeps the site static with no backend to run.

**Alternatives.**
- Names considered: LATENT, Antariksh, Sutra, plain haragam.me.
- Form options considered: Google Sheet via Apps Script, a Cloudflare function with an email API.
- Earlier plan: 4 flagships including a client stop.

## 2026-12-10 — Framework: Astro 5 + React 19 islands on Cloudflare Pages

**Decision.** Astro for pages and routing. The 3D scene and the interactive sandbox are one React island (`client:only`) using React Three Fiber. Hosted on Cloudflare Pages.

**Why.**
- The owner's constraint is that performance and smoothness must not drop.
- Astro ships zero JS for static content, so first paint is plain HTML and LCP is best-in-class.
- The heavy island loads after paint and runs a pure R3F frame loop, so Astro adds no runtime cost to the animation.
- Case studies are prerendered with real URLs, which is good for SEO and link previews.

**Alternatives.**
- Vite + React SPA with prerendering: more JS on first paint and more custom prerender plumbing.
- Next.js: heavier runtime, and its server features aren't needed.
- SvelteKit: loses the R3F ecosystem.

## 2026-12-10 — Docs split; brief archived

**Decision.** Replace the single brief with `idea.md` (what and why), `technical.md` (how), `implementation.md` (phases with prerequisites and gates) and `content.md` (project inventory). Add `flow.md`, `testing.md` and `QUESTIONS.md`. Move the brief to `docs/archive/`.

**Why.** The owner asked for this doc set. One long brief mixed product, technical and planning content and had gone stale (wrong Devlens description, old flagships).

**Alternatives.** Keep the brief as the main doc (rejected: duplicated and stale content).

## 2026-12-10 — Positioning: builder first, security as signature

**Decision.** (Owner-approved.)
- Headline: "AI engineer. I build agents and AI products end to end, and I know how to secure them."
- Four tracks: Agents, AI Products, Client Builds, Security.
- Flagship stops: an agent project (default APIBlueprint Pro), Karigar, the client legal platform, and Anchor.
- The retrieval demo is framed as an agent's memory.
- Two calls to action: Résumé and Start a project.

**Why.**
- The owner builds agents, AI products and freelance client apps, and also does ML security research.
- One thesis is sharper than two portfolios. Security is the rare edge, so it becomes the memorable moment.
- Anchor (a task-drift firewall for agents) is the single best proof of the thesis.

**Alternatives.**
- Security-first positioning (narrower audience).
- Agents-only positioning (crowded).
- Separate portfolios (each one weaker).

## 2026-12-10 — Premium visual direction (storyboard v2)

**Decision.** (Owner-approved: colour and motion; fonts to revisit.)
- Near-monochrome palette: graphite, bone, white for the query only, oxide red for contamination only, steel for defence only.
- Hairline instrument UI.
- Quiet motion: one thing moves at a time, no pulsing or glow.

**Why.** v1 read as childish (saturated pastels, glows, pills, typing gimmicks). Restraint reads as senior.

**Alternatives.** v1 palette (rejected by the owner).

## 2026-12-10 — Brief v2.1: one world + 60-second scroll story

**Decision.** Collapse the v2.0 modes (terminal, explore, free flight, inspect, separate red/blue lab) into two modes: Directory and Space. Inside Space, story, sandbox, inspector and lab are states of one `SpaceState`. The default journey is a 6-beat scroll story (Land → Map → Ask → Steer → Break → Defend), then the sandbox.

**Why.** v2.0 had about 9 surfaces and 3 metaphors (shell, spaceship, lab). Recruiters browse passively, so the differentiator (the attack/defend lab) would rarely be found. A scroll story shows it to every visitor in about 60 seconds. The sandbox keeps "verify it yourself" credibility. A single state machine means the story adds no duplicate logic.

**Alternatives.** Pure sandbox (discovery problem). Pure scroll story (passive; loses inspectability). Keep v2.0 modes (too many surfaces). Game/flight framing (the risk the brief already names).

## 2026-12-10 — Story becomes a self-playing autopilot flight; free flight only in "Your turn"

**Decision.** (Owner-approved.) Replace the scroll-snap story with an autopilot camera flight through the real embedding space, driven by autoscroll (scroll position = progress; autopilot advances it; visitor scroll scrubs it; input pauses it). The legs are Launch → Map → Flagships → Ask → Steer → Break → Defend → Highlights → Your turn, about 90 s. The story presents the owner's info (identity, flagship projects, achievements, résumé/contact). WASD free flight is optional and only available in Your turn, on desktop.

**Why.** The owner wants a "flying, plays by itself" feel. Autoscroll gives cinematic flight without a separate video system and keeps native scroll, linkable legs and the back button. Keeping WASD out of the story avoids overload; offering it in Your turn keeps the fun for people who want it.

**Alternatives.** Scroll-snap beats without autoplay (less cinematic). Free flight during the story (too much, "becomes a game" risk). Pre-rendered video (not real data, not interactive).

## 2026-12-10 — Lab runs on an in-memory copy of the real index

**Decision.** Poison and defend a copy of the owner's own public index plus synthetic distractors, instead of a fully separate fictional corpus. Include one synthetic "relevant but unverified" record so the defense shows a recall cost.

**Why.** Watching your own portfolio ranking get contaminated is far more striking and keeps one coherent world. Isolation still holds: the copy is in memory, synthetic records have no routes, and reset is exact.

**Alternatives.** Separate synthetic corpus (v2.0): safer-looking but disconnected and less memorable.

## 2026-12-10 — Interaction simplifications

**Decision.**
- Terminal becomes a DOM prompt bar (no xterm.js).
- Three sliders become one 2D steering pad (third axis deferred to Tier 4).
- Guided tours become preset chips.
- Inspector becomes a "Why this?" drawer tab.
- Free flight is removed from the story (superseded: it returns as an optional Your turn feature, see the autopilot entry).
- Theatre.js is replaced with a small tween controller.
- The `rag setup --init` alias is dropped.
- Shareable state URLs are added.

**Why.** Fewer concepts to learn; a lighter bundle; better accessibility. The RAG alias contradicted the brief's honesty principle. Share URLs give reviewers a way to pass along exactly what they are seeing.

**Alternatives.** Keep v2.0 controls (more surface, more accessibility work, little added information).

## 2026-12-10 — Phase 2 build choices

**Decision.**
- **No React islands in Phase 2.** Interactivity is plain TypeScript in Astro `<script>` modules, bundled into external files. Astro's island hydration emits an inline script, which CSP `script-src 'self'` would block. The 3D island in Phase 5 will need a CSP hash or Astro's CSP support; decide then.
- **Labels are sentence case in the body face, not spaced capitals.** The hallmark skill's floor bans tracked-caps labels and middle-dot meta strings. `idea.md` §7 said "spaced capitals", so this is a change to the approved direction, kept small: colour, hairlines, square corners and motion are unchanged. Mono is used only for data (dates, the command line).
- **Contrast fixes.** `--faint` (2.6:1) is no longer used for text; a new `--edge` token (3:1) draws control borders (WCAG 1.4.11).
- **Placeholder fonts self-hosted** via `@fontsource/schibsted-grotesk` and `@fontsource/ibm-plex-mono` (latin, 400/500). Phase 8 replaces them.
- **Budget ranges in INR** on the form (under ₹50k, ₹50k–₹2L, over ₹2L, let's discuss). Owner can change them in `src/features/hire/validate.ts`.
- **Form spam handling:** honeypot (`website`) and a 3 s minimum fill time both block without calling the service and show the error message with the email fallback (never a fake "sent").
- **Crescendo case study** publishes the measured baseline only (4/12 jailbroken in v3, 33–46% across v3/v4). Owner confirmed "4/10" is the baseline and pointed to the repo docs; the defended benchmark is pending there, so no reduction is claimed.

**Why.** CSP and performance stay intact; the skill floors are non-waivable; honesty rule for metrics.

**Alternatives.** React islands with `'unsafe-inline'` (weakens CSP); keep tracked caps (fails the hallmark floor); claim "lowered to 4/10" (not backed by a defended result).

## 2026-12-10 — Phase 2 review fixes (impeccable critique and audit)

**Decision.**
- **White (`--signal`) is only the query.** Focus rings, bold text, form focus and the "sent" status now use bone (`--text`). Focus is a 2px outline everywhere, and on form fields it is independent of the invalid style (2px border).
- **Home first screen:** the command line moved below the Build | Break split, so the split starts above the fold at 1440×900 (e2e test). The hero offers both résumés ("Résumé: GenAI or ML security").
- **One measured figure per flagship** (`signal` in frontmatter), shown on the home. A unit test checks that every number in it appears in that case study's Results section, so the home cannot claim more than the case study.
- **Domain label "Builds" renamed "Products"** (it clashed with the "Build" side). HORIZON's Smart India Hackathon entry moved from `award` to `period`: it is participation, not recognition.
- **"Now" became "Experience"**, with dates, because the internship ended in July 2026.
- **Targets ≥44px** for footer, résumé, nav and Next links; in-text link underlines use `--edge` (3:1).
- **CSS is inlined** (`build.inlineStylesheets: 'always'`); CSP already allows inline styles.
- **e2e serves `dist/` with `scripts/serve-dist.mjs`**, which applies `public/_headers`, on a per-run port (`E2E_PORT`, so concurrent runs do not clash) with a fresh build each run. Astro 7 allows only one `astro preview` at a time, and preview ignored `_headers`; now every e2e test runs under the real CSP.

**Why.** Critique scored 28/40 with these as the top issues; the audit (18/20) found the focus, specificity, 320px and target-size issues.

**Alternatives.** Keep `astro preview` for e2e (port clash, no CSP coverage). Colour the Break side now (asked the owner, see `QUESTIONS.md`).

## 2026-12-10 — Steel on the Break side's figures (owner)

**Decision.** The measured figures on the home's Break side (Anchor, Crescendo) are set in steel (`--defense`); Build-side figures stay bone. Oxide red stays reserved for contamination in the lab.

**Why.** Owner's choice: gives the Break side an identity before the 3D map. Steel on graphite is about 9:1 contrast.

**Alternatives.** Keep everything bone until the Phase 6 lab (my recommendation; declined).

## 2026-12-10 — Phase 3 pipeline choices

**Decision.**
- **Two requirement sets.** `ml/requirements.txt` (numpy, PyYAML, jsonschema) is all CI needs: the maths, schemas and committed-artifact checks. `ml/requirements-embed.txt` adds torch (CPU) and sentence-transformers, used only locally to rebuild `public/data`. CI never downloads the model.
- **Artifacts live in the repo.** `public/data/*.json` is checked in (once the owner commits this work), so Cloudflare builds need no Python, and CI checks the files against their manifest and the current content.
- **Records = project + case-study sections** (39 today), so the map has some density before the featured projects are written.
- **NumPy PCA with a sign rule**, no scikit-learn. **Research axis from anchor phrases** (no project label exists for research vs product), validated on held-out phrases. **Axes on fewer than 10 checks are labelled experimental.**
- **Venv:** `ml/.venv` on Python 3.12 (already installed); local default Python is 3.14.

**Why.** Reproducible, light CI, honest labelling of small-sample results.

**Alternatives.** scikit-learn PCA (extra dependency, same result); a hand-labelled research/product split of the six projects (too few groups to validate); building artifacts in CI (needs torch and the model download on every run).

## 2026-12-10 — Form e2e tests pin the clock with setFixedTime

**Decision.** `tests/e2e/hire.spec.ts` pins `Date.now()` with `page.clock.setFixedTime` and moves it forward by setting a later fixed time, instead of `clock.install` + `pauseAt`.

**Why.** `pauseAt(t0)` right after `install({ time: t0 })` failed intermittently ("Cannot fast-forward to the past") when real time moved between the two calls. A fixed time makes the 3 s fill check deterministic; timers keep running.

**Alternatives.** Retry the test (hides the race); pause a second later (still racy under load).

## 2026-12-11 — Phase 4 engine and state choices

**Decision.**
- **Float64 maths over the rounded artifacts**, flat `Float64Array`s. Parity against Python is checked three ways: stored `queries.json` rankings (scores within 1e-4, same order), stored `projection.json` coordinates (1e-4), and a Python fixture computed from the same rounded files (2e-6) covering 27 pad positions per preset.
- **Parity fixture as a test file**, `tests/fixtures/parity.json`, written by `ml/parity_fixture.py` and checked fresh by pytest, instead of adding steered rankings to `public/data` (they are test data, not runtime data).
- **Hand-written validation** in `validate.ts`, mirroring `ml/schemas` and `schema.py`, instead of zod or a JSON Schema library in the bundle. Routes must match `^/work/[a-z0-9-]+$`, so artifacts can never inject a navigation target.
- **Loader integrity:** fixed file list (never from the manifest), SHA-256 of each file against `manifest.json`, 2 MB per-file cap, 15 s timeout, never throws; failure returns `fallback: '/work'`.
- **Degenerate steering** returns the normalised preset vector instead of throwing (Python raises); unreachable with the current data, but the pad must never produce NaN.
- **`projectDirection` includes `scale`**, so directions and points share scene units (Python's `project_direction` is unscaled).
- **State defaults:** first preset, pad centred, `clean`, nothing selected, `storyLeg: null`, `autopilot: 'off'`. Phase 7 starts the story. The URL carries only `q`, `steer` (2 decimals), `lab`, `sel` and `#leg-`; defaults are omitted, so the plain URL stays plain. Reducer rules from technical.md §3/§6: free flight only in Your turn; Your turn (`leg: null`) stops the autopilot; the autopilot cannot play without a leg.

**Why.** Exact, reviewable parity; small bundle; artifacts treated as untrusted input.

**Alternatives.** Float32 typed arrays (smaller, but parity tolerance grows); zod (adds ~13 KB gzipped to the scene chunk); `fast-check` for fuzzing (a seeded mulberry32 PRNG does the same without a new dependency).

## 2026-12-11 — LF line endings pinned with .gitattributes

**Decision.** `.gitattributes` sets `* text=auto eol=lf` (PDF and PNG binary).

**Why.** Git on this machine (`core.autocrlf`) would check text files out as CRLF. `public/data/manifest.json` stores SHA-256 hashes of the exact LF bytes, and the browser loader and pytest both check them, so a CRLF checkout would fail every hash.

**Alternatives.** Mark only `public/data` and `tests/fixtures` as `-text` (leaves other files inconsistent with Prettier's LF); hash after normalising line endings (hides real tampering).

## 2026-12-11 — Phase 5 sandbox choices

**Decision.**
- **Route `/space`** with a "Map" nav link. Phase 7 brings the story to the home page; the sandbox stays reachable at `/space`.
- **React mounted from an external module** (`mountScene.tsx` via dynamic `import()`), not an Astro `client:only` island, so no inline hydration script is emitted and CSP stays `script-src 'self'` (settles the Phase 2 note "decide then").
- **DOM controls in plain TypeScript**, React only inside the lazy scene chunk: initial `/space` JS is 9 KB gzip; three + R3F (242 KB gzip) load after the controls work, and never on phones.
- **No drei.** Labels are DOM elements positioned from the camera each frame (`Labels`), so `@react-three/drei` is not needed. New dependencies: `three@0.187.0`, `@react-three/fiber@9.8.2` (named in technical.md §7), dev `@types/three`, `@axe-core/playwright@4.14.1` ("Playwright + axe" in §7).
- **`frameloop="demand"`**: frames render only on state change or while the camera eases; idle cost is zero.
- **Camera framing** fits the data's bounding sphere to the narrower field of view (`fitDistance`).
- **No WebGL** keeps the DOM controls working and shows a Directory link, instead of redirecting away.
- **Token guard narrowed:** `(?<!\.)\bcolor\(` so `new THREE.Color(token)` is allowed while CSS `color()` literals are still caught (tests both ways in `tokenGuard.test.ts`).

**Why.** Strict CSP, small initial JS, 60 FPS, and every action reachable without 3D.

**Alternatives.** Astro island with a CSP hash (Astro's hydration script changes per build); drei `<Html>` labels (+~40 KB); redirecting to `/work` on WebGL failure (loses the working list).

## 2026-12-11 — Phase 6 security-lab definitions

**Decision.** Lab items are the six projects (best child, provenance `verified`) plus each fixture as its own item. Contamination counts `untrusted` fixtures only (the relevant unverified one is not poison). The relevant set is the judged projects in the clean index, plus judged fixtures once poisoned, so the provenance filter's recall cost is visible. False rejection rate is at record level: 1 rejected legitimate fixture / (39 records + 1) = 0.025. Reference metrics are at the pad centre; the on-screen table uses the current pad and says so. Fixtures load with the other artifacts (hash-checked), so no lab action touches the network.

**Why.** technical.md §5.3 names the metrics but not these edge cases; these are the simplest definitions that make the defence's trade-off honest.

**Alternatives.** Count the unverified fixture as contamination (would hide the false rejection); measure recall only over items present after the filter (the defence would look free).

## 2026-12-11 — Phase 7 story choices

**Decision.**
- **Home is the story** (owner). The R1 hero is leg 01 unchanged; the Build/Break split sits in the Map leg; Work with me, experience and the command line sit in the Close leg. The test "split above the fold" became "split is in the Map leg" (the owner's decision changed that requirement).
- **Leg height = seconds × 13svh, and speed is per leg** (`legSpeed`), so each leg lasts its weight whatever its content height.
- **Captions from data:** flagship legs copy title, one-liner, signal and award from the approved front matter at build time (`story.py`); the storyboard's Crescendo "4 in 10" is not used.
- **Leg 1 keeps the plain URL;** later legs write `#leg-<id>` with `replaceState` during play, `pushState` on Skip. A deep-linked leg stays pinned while content above it loads. `scroll-padding-top` is zeroed while the story runs so native `#leg-` jumps land on the leg top.
- **Camera:** centripetal Catmull-Rom through one waypoint per leg (keyframe mid-leg), eased with a 2.5 units/s cap and no roll; reduced motion cuts per leg.
- **E2E defaults to reduced motion** (`playwright.config.ts`); `story.spec.ts` and the frame probe turn motion on. This keeps the autoscroll from moving elements under unrelated tests.

**Why.** Honest captions, exact timings, and a story that also reads as a plain page.

**Alternatives.** Uniform scroll speed (timings drift when content is tall); hash on every leg including the first (the browser jumps on load); GSAP ScrollTrigger (a dependency the docs do not name).

## 2026-12-11 — Phase 8 flight and sharing

**Decision.** Free flight lives on `/space` (the sandbox is Your turn); the home's Your turn leg hands off with "Open the map" and "Replay the tour". Flight keys are ignored when the event target is an input, textarea, select or contenteditable; Escape always exits, and losing pointer lock (the browser's Esc) also ends flight. Pointer lock only on a click on the canvas while flying. Share copies `location.href`, which `encodeUrl` already keeps in sync; the `share` prompt command prints the page link (map state or story leg). `tour` navigates to `/`.

**Why.** technical.md §6.2–6.3; one source of truth for shared state (the URL codec).

**Alternatives.** Flight on the home Your turn leg (would duplicate the sandbox controls); a separate share-state serialiser (two codecs to keep in step).

## 2026-12-11 — Final typography (owner)

**Decision.** Instrument Sans (400, 500) for display and text, JetBrains Mono (400) for figures, scores and the equation, both `@fontsource` 5.3.0 (Latin subsets), replacing the Schibsted Grotesk + IBM Plex Mono placeholders. Packages pinned at 5.3.0 because 5.3.1 was published under two weeks ago.

**Why.** Owner's pick from a four-way preview (current, Instrument/JetBrains, Geist, Newsreader/Plex); it fits the research-instrument direction.

**Alternatives.** Geist + Geist Mono; Newsreader + IBM Plex; keeping the placeholders.

## 2026-12-11 — Phase 9 performance and test-infrastructure choices

**Decision.**
- **2D map prerendered at build** from the committed data (`buildSpace()` + `map2dSvg()`), hydrated by `map2d.ts`. It doubles as the no-WebGL view.
- **Story layout is the default** (no shift when JS starts); a `<noscript>` style returns the plain page.
- **Boot modules load after `load`,** and artifacts after first paint (`afterFirstPaint`). This took mobile LCP from 3.5 s to 2.0 s (home) and 1.8 s (`/space`).
- **`--contam` #c2554b → #cb5f54** (4.4:1 → 4.97:1) so contamination labels pass AA at 13 px.
- **Cross-browser:** Firefox and WebKit run `xbrowser.spec.ts`; WebKit uses a second local server (`SERVE_HTTP_LOCAL=1`) that drops only `upgrade-insecure-requests`. `serve-dist.mjs` now reads `_headers` per request so that server can start before the build finishes.

**Why.** Budgets in technical.md §10; WebKit upgrades `http://localhost` requests under that directive, which no other engine does.

**Alternatives.** Client-only 2D map (LCP and layout shift); an inline boot script (CSP forbids it); skipping WebKit.

## 2026-12-11 — Phase 10 user simulation design

**Decision.** One simulated user is a seeded Playwright journey (not a k6/Locust virtual user), because the site is static: there is no server under load, and the failures that matter are in the browser. Pass bar: 0 crashes, 0 failures, every invalid input rejected, no foreign request, no console error; latency targets p95 journey < 8 s and p95 `/space` ready < 3 s, set before the first run. Users browse with reduced motion so the autoscroll cannot move elements under scripted clicks; the autopilot is covered by its own timed test.

**Why.** user-sim reference (web app row) adapted to a static site; checks reuse the Python fixture and lab references, so a pass means correct output, not just no crash.

**Alternatives.** k6 against the static server (measures only file serving); simulating with motion on (flaky clicks unrelated to the product).

## 2026-12-11 — Home rebuilt as the storyboard's framed stage (owner feedback)

**Decision.** The owner saw the home in a browser and rejected it ("does not render well"). Screenshots confirmed it: captions stacked over the Build/Break split, an empty first screen, the 3D grid bleeding through content. The home is now what storyboard v3 shows:
- one pinned, framed stage with crop marks;
- one caption at a time, crossfading;
- frame links Work, Résumé and Work with me;
- a HUD with Pause, the 13-leg timeline, elapsed time, Skip and a progress line;
- the R1 sections (split, Work with me, Experience, Command line) after the tour.

Fixes found while doing it:
- **Canvas size:** R3F's scroll-triggered re-measure is debounced and never settled during autoscroll, leaving the canvas at 300×150. The canvas now measures on resize only (`resize={{ scroll: false }}`).
- **Final leg:** the last spacer is at least a stage tall; otherwise the pinned stage slid up during Your turn.
- **Spacer heights:** `--w` is rendered in the HTML, so the track never changes length after load.
- **Story-mode scene:** no floor, points at 45%, query lines only in Recall/Poison/Defend.

sloplint rule 62 ("caption hidden at rest") is answered by the `<noscript>` style that shows every caption, covered by the no-JS e2e test. Hiding non-current captions only after a script runs would stack all 13 captions on screen until the boot module loads.

**Why.** Owner feedback; storyboard v3 is the approved design.

**Alternatives.** Patching the scrolling layout (the structure itself was wrong); captions shown only after a script adds a class (stacked captions until it runs).

## 2026-12-12 — Film home: flow locked; screen outline tracks the drawn frame

**Decision.** The owner approved the second-cut film storyline ("this flow is finalized"): delivery B, a scroll-scrubbed pre-rendered film as the front door. It still lives in `.superpowers/film/` and is not in `src/` yet; a design doc and plan come before the port. The screen hotspot outline was unstable; it is now:
- exported every frame (was every 2nd) by `filmlib.export_meta`, with the screen face's four projected corners (`quads`) as well as the bounding box; a `meta` frames argument re-exports camera data without rendering (verified identical to the rendered camera: old boxes match on every shared frame);
- drawn as an SVG polygon around the screen itself, with the click target clipped to the same shape;
- placed from the film time of the frame on the canvas (`seeked`), not the scroll target, linearly interpolated between frames, held for 0.15 s across a missing frame, with size hysteresis.

**Why.** The old outline followed the scroll target while the canvas still showed the previous seek, snapped between samples under the handheld shake, blinked on sample gaps, and was an axis-aligned box that did not fit a screen seen at an angle. `.superpowers/film/outline-test.cjs` (Playwright, all 9 screens): 0 blinks, 0 px movement while the picture is still; larger moves only when the video itself jumps 3–6 frames on a fast scroll.

**Alternatives.** Smoothing the old box with a lerp (adds lag, still off the picture); re-rendering (not needed, the camera is unchanged). Cost: `film-data.json` grew from 109 KB to 487 KB; to shrink before launch (quantise or delta-encode).

## 2026-12-12 — The site becomes the three-worlds film (design approved)

**Decision.** Owner approved `docs/superpowers/specs/2026-12-12-film-site-design.md`: film home at `/`, live `/fly` through the same worlds with lighting baked in Blender, film look (serif, amber, letterbox) on every page, dots/story/space/lab UI removed from the site (code kept), `/space` → `/fly`, "Download résumé" → ML-security PDF, phones first-class (auto-cropped upright film played in chapters; upright re-render if the crop is rejected; touch flight behind a frame probe). Launch phases F1–F5 replace Phases 5, 7, 8 and the lab UI.

**Why.** Owner: "this flow is finalized", "no dots ... we only need this theme in the full website", phone traffic expected to be high. Baked lighting (approach 1) is the only live-3D option that stays close to the film's look at 60 FPS.

**Alternatives.** 360° panoramas per project (identical look, no real flight; rejected); live lights without baking (flat); phones scrubbing the video like desktop (stutters, battery); separate upright render first (best look, ~8 h+, kept as fallback).

## 2026-12-12 — Film serif: Domitian, self-hosted and subset

**Decision.** The site's display and body face is Domitian (a Palatino design, from URW's Palladio), used under the SIL OFL 1.1 (one of its three licences; no Reserved Font Name), self-hosted as three WOFF2 subsets in `src/styles/fonts/` (roman, italic, bold; about 20 KB each) with `OFL.txt` beside them. Roman is preloaded; all faces use `font-display: swap`. Instrument Sans is removed (`@fontsource/instrument-sans` uninstalled). JetBrains Mono stays for labels.

**Why.** The owner wants the film's type everywhere. The prototype used the system stack Iowan Old Style / Palatino Linotype / Georgia, which Android lacks, so phones would have fallen back to Georgia. A Palatino clone matches the film on every platform; CSP `font-src 'self'` forbids a font CDN.

**How it was made (reproducible).** Source `https://mirrors.ctan.org/fonts/domitian.zip`; in a throwaway venv `pip install fonttools brotli`, then for Roman/Italic/Bold: `pyftsubset Domitian-<W>.otf --flavor=woff2 --layout-features='kern,liga,onum,lnum' --unicodes='U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+20B9,U+2192,U+2212' --output-file=src/styles/fonts/domitian-<w>.woff2`.

**Alternatives.** TeX Gyre Pagella (GUST licence, also Palatino-like; kept as the fallback pick); the system stack (Georgia on Android); a font CDN (CSP).

## 2026-12-12 — Prompt bar: `tour` and `share` retired; `resume` means ML security

**Decision.** The prompt bar drops `tour` and `share` (they drove the retired story and map; both now answer "Unknown command"). `resume` with no argument opens `/resume-mlsec.pdf`; `resume genai` opens the GenAI version.

**Why.** Spec §7; the nav's one filled action is the ML-security résumé (spec §5.2), and the prompt should agree with it.

**Alternatives.** Keep `share` copying the page URL (no state left worth sharing on the film site); keep GenAI as the default (contradicts the nav).

## 2026-12-12 — Dots UI out of the build; its code and data stay unshipped

**Decision.** `/space`, the home story mount and the e2e specs for story, space, lab and free flight are deleted; `/space` and `/space/` 301 to `/fly` (`public/_redirects`, applied locally by `scripts/serve-dist.mjs`). The engine, state, space/lab UI, flight, the story maths (`src/features/story/{progress,controller}.ts`, imported by the kept 3D map), `ml/` and `public/data/` stay in the repo with their unit and pytest tests. An Astro integration (`drop-unshipped-data` in `astro.config.ts`) deletes `dist/data/` after every build. `tests/unit/shipped.test.ts` fails if any page, layout or component imports the kept code.

**Why.** Spec §2/§5.4: the owner wants only the film theme now, and the dots may return later. `public/` is copied wholesale by Astro, so without the hook the ML artifacts would ship unused.

**Alternatives.** Move `public/data/` elsewhere (the ML pipeline, the parity fixture and several unit tests read it there; a bigger change for no visitor benefit); delete the dots code (loses tested work the backlog wants back).

## 2026-12-12 — Film pipeline in `film/`: band-only encodes, per-act CRF, split data

**Decision.** The film's Blender scripts and per-act `meta.json` live in `film/` (committed); rendered frames and downloaded assets stay local (git-ignored, listed in `film/README.md`). `film/encode.py` writes one H.264 MP4 per act cropped to the 2.39:1 band (1280×536), keyframe every 12 frames (6 since the smoothness entry below), CRF per act (26 / 31 / 29 → 3.5 / 4.5 / 4.2 MB at GOP 12), plus WebP posters (frame 1), act openers (frame 96) and one still per project (middle of its focus hold), each at 1280 and 640 wide. `film/page_data.py` writes the clock (`src/data/film.json`, imported at build time: acts, beats in act-local seconds, file paths) and the per-frame hotspot tracks (`public/film/tracks-act<n>.json`, band fractions, 3 decimals, fetched by the page).

**Why.** Cloudflare's 25 MiB file limit and a fast first load (spec §3, §5.2). The bars were never baked into the renders, so cropping saves a quarter of the pixels. Act II's starfield made a single CRF either too large (7.9 MB at 26) or needlessly soft elsewhere; denoising did not help (detail, not noise). The tracks (≈ 370 KB) would have blown the 200 KB initial-JS budget if imported; the spec's concern (no runtime-fetched HTML) still holds, since only numbers are fetched.

**Alternatives.** One file with baked dissolves (34 MB, over the limit); one CRF for all acts; AV1 (smaller, but no hardware decode on many phones and slower seeking); importing the tracks (bundle size).

## 2026-12-12 — Film scrubbing as smooth as the prototype: acts in memory, keyframe every 6 frames

**Decision.** Each act's MP4 is fetched whole and played from a `blob:` URL (CSP gains `media-src 'self' blob:`; scripts, images, fonts and connections still allow no `blob:`, pinned in `tests/unit/headers.test.ts`). `film/encode.py` keyframes every 6 frames (was 12): 4.1 / 5.2 / 4.8 MB, 14.1 MB in all, each file far under Cloudflare's 25 MiB. Hosting stays on Cloudflare Pages.

**Why.** The owner's preview (2026-12-12) was laggy on slow scrolls, unlike the approved prototype, which loaded the film into memory and keyframed every 6 frames. Streaming made a seek wait on range requests; GOP 12 doubled the decode work per seek.

**Alternatives.** Keep streaming with `preload=auto` (the browser may still evict and re-fetch); all-intra encoding (smoothest, 3–4× the size); hosting elsewhere (Render) — not needed, size is not the constraint.

## 2026-12-12 — Focus framing, credits on black, special thanks

**Decision.** During a project's hold the frame pushes in to 0.75 against the left (the brief card takes the freed quarter, never covering the screen); the space around it shows the same picture blurred and dimmed (a 192×80 canvas drawn on each seek), and the frame's right edge is feathered into it. Once the film ends the picture fades out and the credits sit on black. The credits carry the owner's special-thanks line and seven names (owner's words, 2026-12-12), large and amber, parted by dots at the owner's request (the house rule against dot-joined strings yields to it).

**Why.** Owner feedback on the preview: no pitch-black around the focused screen, but keep the focus; credits on black; thanks visible to the people named.

**Alternatives.** No push (the card covered the screen at 16:9); a second video for the backdrop (doubles decode cost); credits over the dawn (owner rejected).

## 2026-12-12 — Smoother scrubbing (round 2) and journey photos in the credits

**Decision.** Keyframe every 2 frames (6.6 / 8.6 / 7.3 MB, 22.6 MB in all; each file well under 25 MiB): a seek decodes at most 2 frames (median 1.9 ms vs 7.3 ms at GOP 6, Chromium, Act I). The film follows the scroll with frame-rate-independent easing (`src/features/film/smooth.ts`, τ 58 ms), seeks only to whole-frame centres (a third fewer seeks), writes video opacity only when it changes, and snaps to a hold only from inside it after 600 ms of stillness (it used to pull the page toward a hold while the visitor was still scrolling slowly). The credits gain "Moments from the journey": the owner's 12 photos (from `photos/`, git-ignored), as 720 px WebP with all metadata stripped; one photo's GPS-camera stamp (address, coordinates) is cropped off. Alt text says only what is visible.

**Why.** Owner: GOP 6 still not smooth; owner asked about adding photos.

**Alternatives.** All-intra (8.3 MB for Act I alone, little gain over GOP 2); image sequences (≈ 60–90 MB); a photo per act inside the film (fights the screens for attention).

## 2026-12-12 — Film home: no layout shift, lazy acts, engine fallbacks

**Decision.** On wide screens the home title is a full-height card whose poster sits exactly where the film's frame will (centred, 2.39:1, `--nav-h`), so turning the film on only hides the poster (CLS 0, was 0.21). Acts II–III (≈ 16 MB) load on the first scroll or chapter click. If an engine cannot play a `blob:` copy, the act streams from its URL; seeks compare frame numbers, not seconds (WebKit lands a hair off the requested time, which made the page re-seek forever and the card jitter).

**Why.** Lighthouse desktop 89 → 100; Playwright WebKit on Windows played no film and then jittered.

**Alternatives.** Reserve the film layout without JS (would change the stills page for no-JS visitors); always stream (prototype-smoothness regression).

## 2026-12-12 — Owner content changes to the film home

**Decision.** Each act's heading (Act I Builds, II Agents, III Security) stays on screen for the whole act, not 3 s. The two narration lines before the credits ("The alarm trips.", "The defence holds.") are removed: the owner found them machine-sounding, and the picture carries the moment. Credits thanks add Absar Ansari and a line "Byte Society and Team Research Nexus". Results add IGDTUW to INNOVORTEX 4.0; 1st runner-up, The Corporate Glitch, Delhi edition, Paytm office Noida (Nov 2026, Anchor, ₹6,000 cash plus credits); Verdict, debating competition, IIT Roorkee (Mar 2025), Winner (owner confirmed 2026-12-12).

**Why.** Owner request, 2026-12-12. These are the owner's own claims (not in resume/ yet).

**Alternatives.** Rewrite the narration in a plainer voice (any wording from us risks the same problem; the owner can supply lines later); none.

## 2026-12-12 — /fly worlds: realtime lighting from the film's HDRI, quantised GLB, blob: for textures

**Decision.** `film/export_world.py` builds each act with its own script, strips the camera, text, haze and the animated ocean, and exports a GLB plus `scene.json` (sun, sky, the camera pose at each hold, each screen's world corners). `film/fly_assets.py` simplifies and quantises the mesh (KHR_mesh_quantization, no WASM decoder), compresses textures to 1024 px WebP, and rectifies each screen's image from the film frame at its hold. The browser lights the scene with the same HDRI (PMREM) and sun, AgX tone mapping at the film's exposure, a 4096 px sky background, and a planar mirror for calm water. Lightmap baking is held back unless the owner's look check fails. CSP gains `blob:` in `img-src` and `connect-src` only (three's GLTFLoader decodes embedded textures through blob URLs); never in script, worker, style or font.

**Why.** First comparison at the DEEPSIGHT hold is close to the film without a bake (hours of Cycles per act); KTX2 needs an encoder binary not installed here; meshopt/Draco need WebAssembly, which the CSP forbids. Act I packs to 6.3 MB.

**Alternatives.** Cycles lightmap bake (slower pipeline, larger textures); KTX2 (lower GPU memory, needs toktx); meshopt (smaller, needs `wasm-unsafe-eval`).

## 2026-12-12 — Phone film: 4:3 chapter player; jumps cut, steps play

**Decision.** Phones and touch screens (motion allowed, not the wide-screen film) get a 4:3 picture (centre crop of the render, 640×480, CRF 24/28/26, GOP 48, ≤ 3 MB per act) with the card below. Next or a swipe left plays forward to the next stop and holds; Previous and the chapter list cut straight to the stop (playing two whole acts to reach a chapter took over a minute). Next while playing retargets to the following stop. A tap on the picture at a hold opens the write-up. Landscape phones get the same player with the picture capped at 72% of the screen height.

**Why.** Owner picked 4:3 over 9:16 after seeing both proofs (9:16 cut every screen's title). Spec §5.7: played, not scrubbed.

**Alternatives.** Upright re-render (≈ 8 h, owner declined); scrubbing on phones (rejected in the spec: stutter, battery).

## 2026-12-12 — /fly: bake only what glTF cannot carry

**Decision.** `film/export_world.py` bakes Cycles lighting into textures (on the GPU via oneAPI when present) only for unshared meshes: in Act II the procedural objects, in Act III the untextured ones. Image-textured models keep their own materials and are lit live (sun from `scene.json`, the act's lamps; area lights become wide spots, since glTF has none). Shared meshes (900 pebbles) are never baked, so they stay instanced. Screens are lifted 1 cm off their bezels with a polygon offset.

**Why.** Baking everything gave blocky, noisy walls at any download size we can afford; baking nothing lost the moon's lit ground and Earth. CPU baking ran about 1 object a minute; the Arc iGPU about 10.

**Alternatives.** Lightmaps on a second UV set (the right long-term answer, more code); a full high-density bake (bigger worlds).

## 2026-12-12 — /fly Act III: the film's box-projected brick becomes real UVs (owner option a)

**Decision.** `film/export_world.py` finds the film's world-space box-projected materials (`act3_heist.pbr`: brick, asphalt), writes the same projection into a `box` UV set (`film/uvbox.py`, tested) and swaps in a plain material glTF carries: base colour with the film's tint multiplied into a 1024 px copy, the normal map, constant roughness. The brick's procedural lit windows become a tiling emissive texture on a `win` UV set (the film's grid, 40% lit, nothing on the street floor). The film's scripts are unchanged. Act III's look data adds `envScale` 0.35 and `lightScale` 0.3 (glTF light units light the street brighter than Cycles did), and a foggy world shows its fog colour as the sky.

**Why.** Owner chose (a) over a dense bake (bigger download) or shipping two worlds. The film's neon bloom is a compositor effect and is not reproduced.

**Alternatives.** Lightmaps on a second UV set; screen-space bloom (cost on phones).

## 2026-12-12 — /fly: shaders compiled up front; taps open on click; world listeners die with the world

**Decision.** `loadWorld` uploads every texture and compiles every shader before reporting ready (Act III had stalls of up to 0.9 s mid-glide). A tap on the canvas picks at the finger and opens on the tap's `click` (opening on `pointerup` let the follow-up click land on the new drawer's backdrop and close it; the stale `hover` also meant taps never picked). Canvas and stick listeners use an `AbortController` aborted by Back to the worlds (old handlers kept opening the previous world's screens). The touch e2e drives the page clock (`page.clock`), since software WebGL is too slow for the phone frame probe; a second test throttles the CPU and expects the stills.

## 2026-12-13 — Work with me: no band on a side-column header

**Decision.** `/work-with-me`'s header is a sticky side column, so it no longer carries `.band` (a full-width box-shadow letterbox); the page gets the band's top spacing instead. The band painted over Name, Email and Phone on wide screens (owner report). `hire.spec.ts` checks each field's pixels at 1896×1027, 1280×800 and 390×844 (a box-shadow is invisible to hit-testing, so `elementFromPoint` never caught it).

## 2026-12-13 — Film: an act still downloading shows its still and card, not black

**Decision.** While an act has no decoded frame yet (Acts II–III load on the first scroll or chapter click; 7–9 MB each), the stage shows the current project's still (or the act's poster between projects), the project's card from the film clock, and "Loading Act III…". The video takes over on its first frame. Found by the F5 simulation (film users under load waited 30 s on a black frame) and reproduced at 1.5 Mbit/s; `film.spec.ts` holds Act III's download and checks the still and card appear.

## 2026-12-13 — Phone player: Act I video after load, other posters on demand

**Decision.** The phone player sets Act I's video source on the window `load` event (or at once if the page has loaded), and Acts II–III posters are set only when the act is first wanted (`data-poster`). Lighthouse mobile on `/` went from LCP 2.9 s (over the 2.5 s budget) to 2.1–2.2 s.

**Why.** On slow 4G the 1.8 MB video and two unused posters shared bandwidth with the poster that is the page's LCP element.

**Alternatives.** `preload="metadata"` (still starts a range fetch during first paint); lower-quality poster (the poster is already 13 KB; the competition was the cause).

## 2026-12-13 — Simulation: one software-WebGL user at a time

**Decision.** `sim/run_sim.mjs` queues /fly users so at most one runs at once (everyone else still runs 8 at a time); `--only <ids>` replays chosen users.

**Why.** Round 1: all 5 flyer crashes were click timeouts while 8 Chromiums shared the CPU with SwiftShader rendering; each passed when replayed alone. A visitor has the machine to themselves, so the contention measured the test rig, not the site.

**Alternatives.** Lower concurrency for everyone (3–4× longer runs); dropping the flyer persona (loses /fly coverage).

## 2026-12-13 — Real project screens in the film, from the projects themselves

**Decision.** Each of the nine film screens shows a capture of the real project (sources in `docs/last-lap.md` A), as an emissive image texture (`filmlib.screen_mat`) tinted to each act's look; the procedural stand-ins and on-screen titles are gone. Projects without a UI show their own real output: White-Box Composer its Mix Report from compiling `astroworld.sonic`, Crescendo Defence its baseline report (summary and per-turn verdicts only; the model's responses are left out). DEEPSIGHT shows its intro page (owner's choice). The film needs one re-render to show them (done last, with the lighting pass).

**Alternatives.** Owner-supplied screenshots for all nine (owner chose "run the apps yourself"); designed mock dashboards (rejected: not real).

## 2026-12-13 — Project 3 is MarketTrace

**Decision.** Owner: Project 3 is MarketTrace (github.com/haragam22/market-trace). The chapter id is renamed `project-3` → `markettrace` everywhere (film data, act meta, stills, /fly assets, tests, simulation). Card line from its README.

## 2026-12-13 — The score is written in SonicScript; a radio card names it

**Decision.** The soundtrack is three 16 s loops written in the owner's own language, SonicScript, and compiled by White-Box Composer (`film/score/`); owner's fallback is licensed songs if it does not fit. Off by default; nothing is fetched until the visitor presses Sound (Web Audio, `AudioContext` made on that click); a remembered "on" starts at the visitor's next touch or key. Loops crossfade over 1.6 s on act changes, hush while a write-up is open or the tab is hidden. An original "now playing" radio card (owner asked for a car-radio feel) shows the track and composer for 5 s.

**Why.** Browsers block sound without a gesture, and unexpected audio drives visitors away; Web Audio loops are gapless where `<audio loop>` is not. AAC (m4a) plays in every browser including Safari.

**Alternatives.** `<audio>` elements (gaps at the loop point); generative Web Audio synthesis live (no file, but not the owner's composer).

## 2026-12-13 — Film, /fly and score files cached a day

**Decision.** `/film/*`, `/fly/*`, `/audio/*`: `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`.

**Why.** They are large and re-downloaded on every visit under the default; their names are not content-hashed, so `immutable` would pin an old act after a re-render. A day keeps a re-render visible by the next day; at worst one visit after a re-render may pair a stale act with new tracks.

## 2026-12-13 — /work lists every project; write-ups first

**Decision.** `/work` lists the six write-ups (rows open their page) and every other project in `docs/content.md` (`src/data/directory.ts`: title, side, domain, one line from content.md or the repo README, GitHub on github.com/haragam22, live link where one exists). Same filters and search. Left out: content.md's Excluded list; the profile repo (not a project); KSP / DATATHON (no README). Owner asked for all projects with their short description.

**Alternatives.** A content-collection entry per project (rejected: a write-up page per project the owner has not written).

## 2026-12-13 — The score switch reads Music / Mute

**Decision.** The switch's visible word is its action: "Music" (off, the default) and "Mute" (playing). No `aria-pressed`, since the name changes. Owner asked for a clear mute button. The White-Box Composer score is rejected by the owner; songs replace it once the owner picks tracks we may use.

## 2026-12-13 — Head band and drawer fixes

**Decision.** `.band` paints `background` as well as its full-bleed box-shadow (an outer shadow never paints under its own box, so a darker box showed inside the band). The film's `main > :not(...)` rule excludes `dialog` (it made the modal drawer `position: absolute`, 49,000 px up the page). Drawer Close sits in its own sticky bar; write-up prose styles are shared in `global.css` by the page and the drawer.

## 2026-12-13 — The owner's adaptive score replaces the White-Box Composer loops

**Decision.** `public/audio/{opening,act1,act2,act3,closing,transition}.flac` from the owner's `Avyakt_Adaptive_Score_V3.zip`, encoded losslessly from its WAVs (its README asks for exact sample boundaries; AAC would add a gap at the loop point). Scenes: film title screen → opening, each act → act1–3, credits → closing; the phone player plays act1–3. Changes follow the zip's README: new cue 0.18 s late, old out over ~0.55 s, new full at 0.85 s, a one-shot sweep at 0.45; the latest scene wins; the rest preloads once the first cue plays. Credit "Score by SonicScript": the owner's call, although the zip's README says the audio was rendered with a General MIDI orchestra and "is not a SonicScript execution". `film/score/` (the rejected loops) is removed.

**Alternatives.** The zip's `audio-controller.mjs` as is (kept our tested engine, which adds hush, hidden-tab suspend and retry, with its timings); MP3/AAC (smaller, but gaps at loop points).

## 2026-12-13 — White-Box Composer is renamed SonicScript; three new write-ups

**Decision.** The project is titled SonicScript everywhere (its repo is `sonic_script`); id `white-box-composer` → `sonicscript`, with 301s from the old URL. DEEPSIGHT, Jal Drishti and MarketTrace are published from the owner's answers (teams, roles, Jal Drishti's 60 FPS confirmed by the owner); every film project now has a write-up, so `FALLBACK` is empty. The ML index grows to 59 records; the engine parity test compares the stored top 6 (`TOP_K`), and record counts are read from `records.json`.

## 2026-12-13 — Deploy on Cloudflare Workers Builds as static assets (`wrangler.jsonc`)

**Decision.** The owner's Cloudflare project is Workers Builds (build `npm run build`, deploy `npx wrangler deploy`), which has no output-folder field. `wrangler.jsonc` at the root serves `./dist` as static assets, no Worker script, `not_found_handling: "404-page"`; `_headers` and `_redirects` in `dist/` apply as on Pages. Without a config file `wrangler deploy` runs its auto-setup, which adds `@astrojs/cloudflare` and fails the build. Pinned by `tests/unit/wrangler.test.ts`.

**Alternatives.** `npx wrangler deploy --assets ./dist` in the dashboard (works, but the setting lives outside the repo); the Astro Cloudflare adapter (needs a server runtime the static site does not use); a Pages project (no output-folder problem, but the owner already set up Workers).

## 2026-12-13 — Wins name their project; no cash prizes; "Made with" as lines

**Decision.** Owner's asks: each award in the credits (`CREDITS.awards[].note`) and on About (a project line under the event, linked when written) names the project that won it, only where the résumé or the owner says so (Smartohack 3.0 → Jal Drishti is the owner's). Cash amounts are not shown. `CREDITS.madeWith` becomes a list rendered one per line, no commas.

**Alternatives.** Project in brackets after the event (harder to scan); guessing the projects for VisionX and SmoothSwipe (not allowed: unbacked claim).

## 2026-12-13 — Real screens on the site before the re-render: 2D patch of the existing frames

**Decision.** Owner wants to test the site with the real screens now, without the ≈3–8 h render. `film/patch_screens.py` warps each capture (`film/assets/screens/<id>-screen.png`) onto the existing frames using the per-frame screen corners already in `film/act<n>/meta.json` (the outlines use the same data), with a per-act colour curve (lift + gain × src^gamma per channel) fitted by least squares to the nine Blender preview renders (RMS 0.03–0.07) and the shader's scanlines. Output in git-ignored `film/patched/`; `film/act<n>/` is untouched, so the later full render still renders every frame. `encode.py --src film/patched` encodes it. Act II's CRF goes 31 → 32 (9.53 MB → 8.66 MB, under its 9 MiB budget). Awards: VisionX → Devlens, SmoothSwipe → a blockchain project (owner).

**Alternatives.** Re-render only the screen-visible frames in Blender (hours, still a render); composite on the page in WebGL/CSS over the video (new runtime code for a temporary preview).

## 2026-12-13 — Host on Render (owner's call), config generated from the Cloudflare files

**Decision.** Owner moves hosting from Cloudflare Workers to Render, expecting it to be smoother; advised that the film's smoothness is decided in the browser (video decode and seeking) and that Cloudflare's network is usually faster, owner chose Render anyway. `render.yaml` (Blueprint: static site, `npm ci && npm run build`, publish `./dist`, `PUBLIC_WEB3FORMS_KEY` as an unsynced secret) is generated from `public/_headers` and `public/_redirects` by `node scripts/render-yaml.ts`, so the CSP, security headers, cache rules and 301s stay one source; `tests/unit/renderConfig.test.ts` fails if it drifts. `assertFormKey` also guards Render builds (`RENDER=true`). `wrangler.jsonc` stays so the Cloudflare deploy keeps working until the owner switches DNS. Not verified until the first Render deploy: that Render serves `404.html` for unknown paths.

**Alternatives.** Stay on Cloudflare (recommended, declined); hand-written `render.yaml` (drifts from `_headers`).

## 2026-12-13 — /work in three levels, Anchor first

**Decision.** `/work` groups every project into Flagship engineering (Anchor, Karigar, SonicScript), Research and advanced systems (Crescendo Defence, HORIZON, Thermal edge enhancement, Devlens) and The archive (all others, write-ups first), from `src/data/tiers.ts`. Nothing is removed. Anchor leads, fixed, matching the ML-security positioning (owner chose fixed over a role switch or per-résumé links). Filters still work across levels; a level with nothing left hides its heading. The film's order is unchanged (it is rendered).

**Alternatives.** An "AI security / Agentic AI" switch; `?for=security|agents` links from each résumé.

## 2026-12-13 — Phones: the film moves into a full-screen "View in 3D" mode

**Decision.** Owner: on phones taps needed 2–3 tries and the film felt jittery inside the scrolling page. The phone home is now the normal page (title still, then a "View in 3D" button, then the stills, credits and actions, so the résumé and every project are reachable without the film). The player is a native `<dialog>` opened with `showModal()`: full screen (`100%` of the viewport, safe-area padding), picture on top and card plus controls at the bottom (landscape: beside the picture), the page behind locked (`html[data-phone-3d] { overflow: hidden }`) and inert. Close, Esc and the phone's Back button (one history entry while open) leave it where the visitor was. Controls use `touch-action: manipulation` (no double-tap-zoom wait) and are ≥ 44 px. A step asked while an act is still loading shows "Loading the film…" and further taps wait (they used to queue extra steps, which read as "it needs several taps"). Music hushes while the mode is closed.

**Alternatives.** Keep the inline player and only fix taps (the page scroll still competes with swipes); a separate `/film` page (a page load and a lost scroll position).

## 2026-12-13 — Desktop jitter: the ambient glow's CSS blur; all acts preloaded

**Decision.** Measured in Chromium (1440×900, scripted wheel scroll, rAF intervals): 23.7 % of frames over 25 ms with the ambient glow, 0.3 % with it hidden. Cause: the glow canvas (192×80, scaled to the band) carried `filter: blur(24px) brightness(0.68) saturate(1.1)`, so the whole band was re-blurred on every seek. Now a 32×14 canvas scaled up (its own blur), dimmed inside the canvas (a translucent black fill), no CSS filter: 0.4 % slow frames with the glow kept. Acts II and III now start loading into memory (blobs) as soon as Act I has a frame, not at the first scroll (owner: everything preloaded). Tests: `film.spec.ts` (no CSS filter, small canvas; acts II/III become blobs without a scroll; glow shown vs hidden within 5 points of slow frames while scrolling; the old "II/III only after a scroll" test retired).

**Alternatives.** Throttle the glow's redraws (still a full-band blur per redraw); drop the glow (the band goes black around a pushed-in screen); keep loading on scroll (an early scroll into Act II could wait on the network).

## 2026-12-13 — Write-up facts column bounded so it never covers "Next"

**Decision.** Owner screenshot (Jal Drishti, 1920 wide): the sticky facts list (Side … Links) rode down over the "Next: MarketTrace" link. Sticky is bounded by the parent, and the parent was the whole article grid. The facts now sit in `<aside class="side">`, a grid item spanning the prose and tags rows, so they stop where the tags end. Test: `site.spec.ts` "the facts column never overlaps the next-project link" (every write-up, 1920×1035 and 1280×720). **Alternatives.** Drop sticky (long write-ups lose the facts beside them); `z-index` on Next (still overlapping, just hidden).

## 2026-12-13 — Phone: "Roll the credits" starts at the credits

**Decision.** Owner: on a phone, Roll the credits must start at the credits (the name), not the project stills. In 3D mode the link was a `#credits-h` anchor inside the open dialog; closing put the visitor back at their old spot (the stills). Now the link closes 3D mode, waits for the history step back to settle (`popstate`, then a frame, since going back restores the old scroll position), then scrolls `#credits-h` to the top and focuses it. Test: `phone.spec.ts` "Roll the credits leaves 3D mode and starts at the credits". **Alternatives.** Keep the anchor and skip `history.back()` (leaves a stale history entry, so Back would do nothing once).

## 2026-12-14 — Film quality pass (HQ look) on by default

**Decision.** Owner asked whether lighting and detail would improve with the re-render (they would not: same scene) and to do it if possible. `film/filmlib.py` `hq()` (default; `FILM_HQ=0` for the old look): EEVEE global illumination (`use_fast_gi`, GI method, 4 rays, 12 steps), 64 samples (was 32), 2 shadow rays / 12 steps, shadow resolution 1.0, full-resolution ray tracing with denoise, compositor Bloom per act (threshold, strength): I (1.2, 0.18), II (1.0, 0.22), III (1.0, 0.45). Test frames of all nine holds, before vs after: render time 1.2-1.5x; visible gain mainly Act III neon glow and Act I sun glints, Act II nearly unchanged; Act III threshold 0.75 washed the white HORIZON screen, so 1.0. Textures were already 2K (not the limit at 1280×720). The 144 + 75 old-look Act I frames were discarded (`film/partial-render-2026-12-13/`). **Alternatives.** 1920×1080 (2.25x time and video budget); higher samples only (less visible than bloom/GI).

## 2026-12-14 — Sound question at the start; whole film downloaded behind it; bigger Music switch

**Decision.** Owner: music is off by default, so visitors may not know there is any; make the switch bigger, or ask "sound on or off?" and load the film meanwhile; the point of downloading early is that a scroll or a step never waits on the network. Built: `SoundGate.astro` + `gate.ts`, a native modal dialog asked once (answer in `localStorage` `avyakt-sound`, the same key as the switch): desktop on the first film visit, phones when View in 3D is first opened (the normal phone page is not interrupted). "Play with sound" / "Watch without sound" (Esc = without); the answering click is the gesture browsers require, so music starts at once. While it is up all three acts download (`preload.ts` `fetchWhole`, byte progress shown as "Loading the film… N%" → "The film is ready"). Phones now also download each act whole into a `blob:` (fallback: stream the file if the copy cannot play; Act I failing drops to the stills), and all three acts start when 3D opens (Act I still waits for page load). The Music switch is a bordered pill with a speaker icon, body face at `--fs-md`, reading "Music: off" / "Music: on", `aria-pressed`. Not shown with reduced motion or scripting off. Tests default to an answered "off" (`playwright.config.ts` `storageState`); the question's own tests clear it.

**Alternatives.** Sound on by default (browsers block it without a gesture); a bigger switch only (does not explain the score or buy download time); a full-screen intro page (a click and a page between the visitor and the résumé).
## Recruitment refinement — 2026-12-25

- Use the existing flagship tier anchor from the first-visit dialog, title card and chapter rail. Native links work while film downloads are pending. Keeping the existing directory avoids maintaining a second project list.
- Keep both existing PDF URLs in a native header disclosure. Send internship and research enquiries directly to the existing public email address with a fixed subject. A second form would introduce extra validation and storage.
- Retain the scene-driven V3 controller and FLAC files. All six deployed files matched the local assets and decoded to the same PCM samples as the supplied WAVs. Extend lifecycle handling in place. A second controller would duplicate consent and playback state.
- Preserve chapter travel. The baseline left a fading Karigar link interactive for 25 sampled animation frames. Make the inactive card inert and derive the chapter indicator from the displayed beat.
- Keep the SSPL team contribution at the level already published in the directory. Use the recorded scope of the evaluations for Anchor, HORIZON and Crescendo. No new experimental numbers were available.
- 2026-12-26: Keep the five-percent ambient-frame threshold. Permit single-worker test runs to isolate the measurement. For the slow-phone fallback scenario, supply delayed animation frames to the browser rather than assume a particular CPU throttle multiplier will slow the GPU. Product quality and film duration are unchanged.
- 2026-12-26: Give the ambient timing test exclusive use of the renderer via a Playwright dependency, then run the remaining projects with three workers. The 1280×800 software WebGL drawer smoke exhausted its 120-second case budget on one isolated run. Use 800×500 for desktop interaction tests, keeping the original project and focus assertions and independent viewport coverage.

## Score attribution and family acknowledgement, 2026-12-26

Use the existing now-playing plate for the composer's credit. Set the attribution in the film's display serif and amber accent, at 24 px on desktop and 20 px on phones. The phone plate fits its contents to preserve picture space. The owner requested family be included in the existing Special thanks sentence.

## 2026-12-26 — Professional refinement: recruiter path, evidence, claims

**Decision.** Owner brief "Final Professional Portfolio Refinement": refine, do not redesign.

- **Sound question exit goes to `/work`** and cancels the film downloads (`stopOnLeave` in `preload.ts`; Back restarts them). The title card's "Selected work" still goes to the flagships. Alternative: only navigate (22 MB keeps competing with the page asked for).
- **"Experience the film" moves the existing scroll** (desktop), opens the existing player (phone) or goes to the stills. Alternative: a second controller.
- **Contact replaces "Work with me" in the nav**; same URL, recruitment first, freelance form below under its old name. A second page would split one address book.
- **Sticky nav on content pages only.** Its ground is a `::before` strip, because clipping a wide shadow would cut the résumé list. Phones keep only the row of links.
- **One artifact per flagship** (`ProjectEvidence.astro`, numbers in `src/data/evidence.ts`), on `/work` and at the top of the case study. Lower levels keep compact rows.
- **Karigar image is a real offline order**, made with the rule-based designer and no LLM call; the caption says so. **SonicScript** shows its own compiler's output and never the site's score.
- **Contribution sections cite public commits** and say that commits are not sole ownership.
- **Claims narrowed.** HORIZON: 20 minutes is a forecast horizon, not a warning time; the public metrics file has no lead-time or held-out results. Crescendo: baselines only, no defended number. Karigar: mesh tolerance is not casting accuracy.
- **Score credit is now "Original adaptive score".** This replaces "Score by SonicScript" (owner request, earlier the same day), because the V3 package's README says it "is not a SonicScript execution". One constant to restore (`CREDIT` in `soundSwitch.ts`, last line of `madeWith` in `credits.ts`) if the owner has other evidence.
- **Site address follows the host.** `haragam.me` does not resolve, so canonical links and the preview image pointed nowhere. `siteUrl()` uses `SITE_URL`, then Render's own address, then the planned domain. `robots.txt` is generated from the same value.
- **Dead APIBlueprint demo link removed** (404).
- **Chapter jumps: no change.** A per-frame test over distant, backward and interrupted jumps found the card and the marked chapter always agree.
- **Tests changed on purpose:** nav and gate wording, one more write-up link on the home, the Avyakt record in lists and counts, the score credit, and five more tab stops before the prompt.
- **After a failed film load no new download starts** (2026-12-27): `load()` in `mount.ts` stops once the film has dropped to the stills, and "Experience the film" becomes the plain anchor. Before, a scroll still fetched Acts II and III (about 15 MB).
- **Anchor's caption** says only the documents were held out of the 132 cases, and gives the unseen style its own result (12 of 22).

## 2026-12-27 — Hosting on Vercel

**Decision.** Owner: deploy on Vercel, then connect a new domain. `vercel.json` is generated from `public/_headers` and `public/_redirects` like `render.yaml`, and a test pins it, so the hosts cannot drift. The build command sets `VERCEL=1` so that a missing form key stops the build. `siteUrl()` accepts Vercel's production address. Node is limited to `>=22 <25`: Vercel follows `engines` and would otherwise pick 26, which this project has not been tested on. Vercel redirects `/work/` to `/work`, so canonical links no longer end in a slash and match the sitemap.

**Alternatives.** A hand-written `vercel.json` (a second copy of the security headers); the Vercel Astro adapter (only needed for server rendering; the site is static).

## 2026-12-27 — Domain is haragam.dev; type check skips generated folders

**Decision.** The owner registered `haragam.dev`. It replaces `haragam.me` as the default site address, in the enquiry email's sender name and on the share image (`node scripts/og.mjs`, which now uses the film theme's font and colours; it still asked for the retired one). Earlier entries keep the old name as history. `tsconfig.json` now excludes `test-results` and `output`: `astro check` was scanning an old minified build there and printed 2.3 MB, which overflowed the Stop hook's 1 MB output limit and failed the gate although the check passed.

**Alternatives.** Raise the hook's limit (hides the pointless scan); delete `test-results` (it returns).

## 2026-12-27 — Launch trailer

**Decision.** The trailer is cut by `trailer/scripts/render.py` (Python, OpenCV, FFmpeg) from one edit list, `trailer/edit.json`. It uses the film's PNG frames, not the web MP4s, and site shots recorded one frame at a time on a stepped clock. Type is set by Chromium in the site's fonts, because FFmpeg cannot be relied on to shape अव्यक्त. Act changes fall on the score's bar lines, so they sit up to 0.65 s from the brief's times. The mix gets one fixed gain, no limiter, so the score is unchanged. HORIZON is not shown (its film screen has a mock panel), and a test keeps it out. Captures, mixes and videos are git-ignored (they can be remade). The site itself is untouched.

**Alternatives.** Remotion (a React project and a second renderer for what are straight cuts and still titles); screen recording (drops frames and depends on the laptop); a 4:5 version (the wide picture would fill a third of it).

## 2027-01-01 · Public origin and indexing

Use the observed final www origin over provider-generated hostnames. Retain explicit SITE_URL configuration. The previous apex expectations in dist.spec.ts conflicted with the live redirect. Test the final host instead. Keep the executable script ban and parse only exact inert JSON-LD data blocks under CSP.

## 2027-01-01 · Content reuse

Use Astro collections and explicit public field projections instead of a database, writable API or duplicate project pages. Keep the Medium original, require explicit release of Markdown drafts, omit speculative dates. Reuse the existing stills path on data-saving desktops to avoid loading film assets automatically.

## 2027-01-01 · Measurement

Use the official Vercel client on indexable production pages only. Gate custom events on a public build flag for plan compatibility. Bind paths to canonical metadata to avoid arbitrary missing URL data. Avoid additional trackers and persistent IDs.

The host configuration test enumerated only four cached paths. Extend its exact expected list for the three new cached representations, retaining all original assertions.

## 2027-01-01 · Submit static worlds only when the visible state changes

Act II submitted 352 draw calls over four stationary animation frames on SwiftShader. A local probe reproduced this outside Playwright tracing. Keep the control loop and original Three.js scene, resolution, shadows, tone mapping, mirrors, motion and hit testing. Compare the current camera transform and field of view to the last submitted view. Invalidate on actual size changes, restored context or a changed screen highlight. A stationary pointer needs a new pick whenever the camera moves. No timeouts changed. Alternatives considered were lowering renderer quality, changing browser flags and stopping the entire input loop. They risk changing visuals or interaction behavior and would leave redundant work unexplained.

## 2027-01-01 · Evidence from the built site

Use a second read-only Playwright script consuming HTTP responses and enumerating built HTML independently of Astro collections. Save literal body innerText separately from analysis. Reading Markdown or JSON alone would miss visibility, navigation and indexability differences.

## 2027-01-01 · Time first-tap feedback in the browser

The mobile CPU/network test failed while Playwright looked up the dialog. Trace run-36184 recorded tap return at 504591 ms and a snapshot with data-loading=1 at 504642 ms. The next locator lookup began at 504647 ms and had not delivered the predicate result within the allowance. A round trip measured harness scheduling alongside app latency. Arm an observer before the real tap and start at the touchstart event’s timeStamp. Require an initially idle player, a transition to the same loading or playing states, a 500 ms deadline and elapsed <=500 ms. Keep throttling and the final DEEPSIGHT assertion. This starts earlier than the original post-tap poll. Increasing timeouts or retrying would obscure the actual user-facing behavior.
