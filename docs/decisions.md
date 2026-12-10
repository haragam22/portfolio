# Decisions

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
