# Avyakt — Implementation plan

Work phase by phase. A phase starts only when its **Prerequisites** are met and is **Done** only when every **Gate** item passes, the test gate is green, the `phase-reviewer` agent confirms the gate, and (where marked 🔒) the `security-breaker` has no open critical/high findings.

Status values: `not started` · `in progress` · `blocked` · `done`.

Releases: **R1** after Phase 2 (professional portfolio live) · **R2** after Phase 5 (semantic sandbox) · **R3** after Phase 10 (full flagship launch).

---

## Phase 0 — Content and decisions

**Status:** in progress (positioning, flagships, stack, name and form decided; 4 small questions open)

**Prerequisites**
- Owner answers in `QUESTIONS.md` (done for the main set; Q1–Q4 open).

**Tasks**
- [x] Fold answers into `idea.md`, `technical.md`, `content.md`; log decisions in `decisions.md`.
- [x] Confirm the 6 flagships and the featured list; record the owner's role on each team project.
- [ ] Answer open Q1–Q4.
- [ ] Write the 6 flagship case studies (problem, built, role, decisions, measured result or limitation, links) in `content/projects/`, using only résumé and README facts; owner reviews each.
- [ ] Short case studies for the featured projects.
- [ ] Register `haragam.me`; create the Web3Forms access key (owner).

**Gate (Done when)**
- [ ] Q1–Q4 answered and folded in.
- [ ] 6 flagship case studies approved by the owner, with no placeholder claims.
- [ ] Every featured project has a short case study or is removed from `content.md`.
- [x] Framework, hosting and form service decided and logged.

---

## Phase 1 — Foundation

**Status:** not started

**Prerequisites**
- Framework and hosting decided (done). Owner has added the GitHub remote.

**Tasks**
- [ ] Scaffold Astro 5 + React 19 + TypeScript strict at the repo root; ESLint, Prettier, Vitest, Playwright, pytest.
- [ ] CI (GitHub Actions): install, lint, unit tests, build, dependency audit.
- [ ] Deploy an empty shell to Cloudflare Pages with `_headers` (CSP, HSTS, etc.); connect `haragam.me` when registered.
- [ ] Design tokens from `idea.md` §6 (colour, spacing, type placeholders, motion durations/easings) as CSS custom properties.
- [ ] Fill in commands in `CLAUDE.md`; write `flow.md` and `testing.md` for the real setup.

**Gate (Done when)**
- [ ] `npm ci && npm run lint && npm test && npm run build` pass locally and in CI.
- [ ] Live URL serves the shell over HTTPS with CSP and security headers verified.
- [ ] Tokens file exists and is the only source of colours and durations.

---

## Phase 2 — Directory, land screen, prompt bar, Work with me → **R1** 🔒

**Status:** not started

**Prerequisites**
- Phase 1 done. Phase 0 case studies approved. Web3Forms access key available.

**Tasks**
- [ ] Prerendered home: name, headline, Work · Résumé · Work with me (no 3D).
- [ ] Directory: project list with Build/Break and domain filters, status, lexical search; case-study pages with stable URLs; About (experience, education, achievements, certifications).
- [ ] Résumé links to both PDFs (GenAI, ML security), copied from `resume/` to `public/`.
- [ ] Work with me page and form (`idea.md` §5, `technical.md` §6.4).
- [ ] Prompt bar with allowlisted parser: `help`, `whoami`, `work`, `open`, `resume`, `contact`, `hire`, `search`, `clear`.
- [ ] Metadata, Open Graph images, sitemap, robots.
- [ ] Run the `hallmark` skill on the landing and Directory (global frontend rule).

**Gate (Done when)**
- [ ] A visitor understands who the owner is and opens any project or either résumé without the 3D bundle.
- [ ] A real test submission reaches the owner's inbox; error state shown when the service fails (mocked in tests); honeypot and timing checks tested.
- [ ] Prompt parser tests cover allowlist, malformed input and injection-as-text.
- [ ] Lighthouse: LCP ≤ 2.5 s, CLS ≤ 0.1 on the home page (method recorded in `testing.md`).
- [ ] Keyboard-only walkthrough passes; no broken links.
- [ ] security-breaker: no open critical/high.

---

## Phase 3 — Offline ML pipeline

**Status:** not started

**Prerequisites**
- Phase 0 done (records content stable). Python environment pinned.

**Tasks**
- [ ] `ml/build_index.py`: records → embeddings (pinned model) → PCA 3D/2D → steering axes → presets → artifacts + manifest.
- [ ] `ml/evaluate_projection.py`, `evaluate_steering.py`: explained variance, neighbour overlap, held-out axis checks.
- [ ] Schema validation for every artifact.

**Gate (Done when)**
- [ ] Rebuilding from the same inputs produces byte-identical artifacts (hash match).
- [ ] pytest covers normalisation, PCA mapping, steering maths, schema checks.
- [ ] `evaluation.json` holds real measured values; weak axes disabled or labelled.
- [ ] No private data in `public/data/` (manual review recorded).

---

## Phase 4 — Browser engine and state

**Status:** not started

**Prerequisites**
- Phase 3 artifacts.

**Tasks**
- [ ] `engine/semantic`: cosine top-k, deterministic tie-break, parent aggregation, steering, projection.
- [ ] `state`: `SpaceState`, reducer, URL codec with allowlist and clamping.
- [ ] Artifact loader with validation and Directory fallback.

**Gate (Done when)**
- [ ] Parity tests: browser ranking and projection match Python reference outputs for every preset.
- [ ] URL codec round-trips; invalid input falls back to defaults (fuzzed).
- [ ] Engine has no React/Three imports (lint rule or test).

---

## Phase 5 — Space sandbox → **R2**

**Status:** not started

**Prerequisites**
- Phase 4 done.

**Tasks**
- [ ] Scene: real points, region labels, flagship labels with leaders, floor grid, neighbour lines, click-to-fly camera.
- [ ] Preset chips, 2D steering pad with live equation, ranked list.
- [ ] Drawer: case study + "Why this?" (scores, neighbours, steering contribution, projection caveat).
- [ ] Mobile 2D view; WebGL-failure fallback to the Directory.

**Gate (Done when)**
- [ ] Every scene action has a non-3D equivalent.
- [ ] Rankings on screen equal engine output (E2E check on presets).
- [ ] 60 FPS target met on the reference laptop (recorded); mobile 2D usable.

---

## Phase 6 — Security lab 🔒

**Status:** not started

**Prerequisites**
- Phase 5 done. Lab fixtures and relevance judgments agreed with the owner.

**Tasks**
- [ ] Synthetic fixtures incl. one relevant-but-unverified record; relevance judgments for lab presets.
- [ ] `engine/lab`: index copy, poison, provenance filter, metrics.
- [ ] `ml/evaluate_security.py`: offline reference results.
- [ ] Lab switch UI, rank deltas, metrics card, reset.

**Gate (Done when)**
- [ ] In-browser lab metrics match offline references exactly.
- [ ] Reset restores the exact clean state; live index never mutated (test).
- [ ] No network request from any lab action (E2E network assertion).
- [ ] Threat model and limitations visible in the UI.
- [ ] security-breaker: no open critical/high.

---

## Phase 7 — Autopilot story

**Status:** not started

**Prerequisites**
- Phase 6 done. Storyboard v2 approved (done 2026-12-10).

**Tasks**
- [ ] `story.json` with the 13 legs from `idea.md` §4 (6 flagship stops).
- [ ] Autoscroll controller (scroll = progress), pause on input, idle resume, Pause/Skip, leg hashes.
- [ ] Flight spline from real waypoints; capped speed and banking.
- [ ] Captions, flagship cards, Close leg CTAs; reduced-motion crossfade path.

**Gate (Done when)**
- [ ] A visitor who touches nothing sees identity in ≤10 s, six flagships, Poison and Defend by ~78 s, and Your turn by ~92 s (Playwright timed run).
- [ ] 60 FPS budget holds through the whole autopilot on the reference laptop (trace recorded).
- [ ] Pause, Skip, Résumé and Work with me work at every leg.
- [ ] Each leg deep link opens in the right state; back button works.
- [ ] Reduced motion: no autopilot or camera flight.

---

## Phase 8 — Your turn, sharing, polish

**Status:** not started

**Prerequisites**
- Phase 7 done.

**Tasks**
- [ ] Your turn hand-off; free flight controller (desktop); Replay tour.
- [ ] Share URL + `share` command.
- [ ] **Final typography** (owner wants better fonts): shortlist 3 pairings, owner picks, update tokens.
- [ ] Signature moments tuned (assembly, flight feel, neighbour lines, live equation, poison/defend).
- [ ] Run `impeccable` critique/polish pass on the full experience.

**Gate (Done when)**
- [ ] Free flight never captures keys from inputs; Esc always releases (tests).
- [ ] Shared URL reproduces the exact state.
- [ ] Owner signs off on type and motion.

---

## Phase 9 — Hardening 🔒

**Status:** not started

**Prerequisites**
- Phase 8 done.

**Tasks**
- [ ] Performance pass against budgets; bundle analysis.
- [ ] Accessibility audit (keyboard, screen reader, reduced motion, contrast).
- [ ] Security review: CSP, headers, dependency audit, artifact privacy review.
- [ ] Cross-browser and real-device testing (Chrome, Firefox, Safari, Android, iOS).

**Gate (Done when)**
- [ ] All budgets in `technical.md` §10 met and recorded.
- [ ] No critical/high from security-breaker; no blocker a11y issues.

---

## Phase 10 — User simulation and launch → **R3**

**Status:** not started

**Prerequisites**
- Phase 9 done.

**Tasks**
- [ ] `user-sim` skill: ≥1,000 simulated visitors (recruiter, reviewer, client, mobile, reduced-motion, keyboard-only, no-WebGL personas).
- [ ] Turn every failure cluster into a reproducing test and fix it.
- [ ] Publish Avyakt's own case study (architecture, evaluation, limitations).
- [ ] Real reviewers (2–3 people) try it; record feedback.

**Gate (Done when)**
- [ ] User-sim pass bar met; all clusters fixed with tests.
- [ ] `idea.md` §8 success criteria checked with real reviewers.

---

## Backlog (after launch, never blocks release)

Third steering axis · PCA/UMAP comparison · browser-local semantic query embeddings · query-sensitivity demo · hybrid ranking and anomaly-score baselines · Anchor/Crescendo activation inspector from publication-safe artifacts · touch free flight.
