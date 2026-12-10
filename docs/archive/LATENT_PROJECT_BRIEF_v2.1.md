# LATENT — Project Brief (ARCHIVED)

> **Superseded on 2026-12-10** by `docs/idea.md`, `docs/technical.md` and `docs/implementation.md`. Kept for history only. Do not build from this file. Known stale points: Devlens is described here as "hybrid retrieval" (it is an AI onboarding navigator); the flagship list, positioning and visual direction have changed.

> Explore intelligence. Challenge its boundaries.

**Owner:** Har Agam Deep Singh  
**Version:** 2.1 · 10 December 2026  
**Status:** Development-ready proposal  
**Category:** Personal portfolio / interactive ML visualization / adversarial ML sandbox  
**Target audience:** AI/ML researchers, ML security engineers, GenAI teams, technical founders and internship recruiters  
**Deployment:** Static-first, zero required runtime backend or paid inference

> **What changed in 2.1:** one world instead of separate modes; a self-playing autopilot flight (autoscroll, ≈90 s) as the default journey that presents the owner's info and then hands over with "Your turn" (where optional free flight lives); terminal becomes a persistent prompt bar; three sliders become one 2D steering pad; the inspector becomes a drawer tab; the red/blue lab becomes a Clean / Poisoned / Defended switch inside the same scene, running on an in-memory copy of the real index; shareable state URLs; xterm.js, Theatre.js and the `rag setup --init` alias removed. Rationale in `docs/decisions.md`.

---

## 0. Visitor journey (read this first)

The site **plays itself**. After the land screen, an autopilot camera flies through the real embedding space while the page autoscrolls. Each leg of the flight presents one part of the owner's story. At the end, the visitor gets **their turn**: full controls, including optional free flight.

```text
 LAUNCH ─► MAP ─► FLAGSHIPS ─► ASK ─► STEER ─► BREAK ─► DEFEND ─► HIGHLIGHTS ─► YOUR TURN
  0s       ~8s     ~16s        ~36s   ~46s     ~56s     ~64s      ~74s          ~90s
 └───────────────────── autopilot flight (autoscroll, ≈90s) ─────────────────┘  sandbox
```

| Leg | Flight | Visitor sees | Underlying state |
|---|---|---|---|
| **Launch** | Boot lines dissolve into points; camera launches into the cloud. | Name, specialization line, **Projects · Résumé · Contact** buttons (persist all flight). | Directory HTML first; scene lazy-loads after LCP. |
| **Map** | Wide sweeping arc across the whole space. | Caption: *every point is a real piece of my work, placed by its meaning.* Clusters labeled. | PCA coordinates. |
| **Flagships** | Slow fly-by of each flagship project (3 at launch: Devlens, Crescendo if publishable, one more). | Card per project: problem, what I built, one measured result, link. Neighbor edges light up. | Selected record per stop; original-space top-3 neighbors. |
| **Ask** | Dive toward the `ML Security` query point. | Ranked list slides in. Caption explains semantic retrieval. | Preset `q0`, cosine top-k, parent aggregation. |
| **Steer** | Flight path bends as the steering puck moves on its own. | List reorders live; equation under the pad updates. | `q = normalize(q0 + a·v_research + b·v_security)`. |
| **Break** | Camera holds; red synthetic records streak into the space. | A real project slides down the list (↓2). Caption states the threat model. | Lab `poisoned` on in-memory index copy. |
| **Defend** | Defense sweep passes through the cloud. | Red points crossed out; metrics card with contamination and recall cost. | Lab `defended` (provenance filter). |
| **Highlights** | Camera pulls back to the full space. | Achievements, hackathons, experience, skills; large Résumé and Contact actions. | Static content over the scene. |
| **Your turn** | Autopilot hands over. | "Your turn" prompt: chips, steering pad, lab switch, prompt bar, drawer, and optional **free flight**. | Sandbox; same state machine. |

**Autopilot rules**

- **Autoscroll is the playback.** The page is a tall scroll track with the scene pinned (sticky). Flight progress equals scroll position. Autopilot smoothly advances the scroll; the visitor scrolling up or down scrubs the flight forward and back.
- Any wheel, touch, drag or key input pauses autopilot. It resumes after about 4 s idle unless the visitor pressed **Pause**.
- Always visible: **Pause/Play**, **Skip to your turn**, **Résumé**, **Contact**, **Directory**.
- Each leg has a URL hash (`#leg-break`), so legs can be linked and the back button works.
- The story only sets state on the sandbox. There is no second implementation.
- No WASD or flight controls during the story. Free flight exists only in **Your turn**.
- Reduced motion: no autopilot and no camera flight; legs advance on Next/scroll with crossfades.
- Mobile: same legs over a 2D projection at lighter quality; autopilot on, flight off.
- **Product test:** a first-time visitor who does nothing knows who the owner is within 10 seconds, has seen the flagship work, and sees a real retrieval failure and its defense within about 70 seconds.

**Two modes total**

- **Directory:** the plain, fast list of projects and case studies. It is the default for no-WebGL, failed artifacts, and anyone who wants it.
- **Space:** the scene. Autopilot story, sandbox, inspector and lab are *states* inside it, not separate modes.

---

## 1. Vision

LATENT is a personal portfolio that behaves like an experimental machine-learning environment rather than a conventional website. Visitors see the owner's work laid out as a real embedding space, steer a semantic query through it, and then watch that same retrieval get poisoned and defended.

The website demonstrates three capabilities through its own implementation:

- **Explore:** represent and retrieve real technical work using sentence embeddings.
- **Attack:** observe retrieval failure under controlled, synthetic corpus contamination.
- **Defend:** compare a defensive retrieval policy using reproducible experiments and measured trade-offs.

The site is itself a flagship engineering project. Its mathematical behavior must be defensible in an ML interview, its security experiments must be honest, and its visual experience must be memorable.

### What makes it different

Similar embedding-space portfolios exist. LATENT competes on three things, none of them a claim of being the first:

1. **It attacks itself.** The visitor watches the owner's own portfolio ranking get contaminated, then defended, with real metrics.
2. **Everything is traceable.** Any score on screen can be traced back to a real embedding, an equation and a documented artifact.
3. **It is one coherent world.** Story, exploration, inspection and the lab all happen in the same scene and state machine.

The project draws on the owner's work in hybrid retrieval (Devlens) and activation steering / jailbreak defense (Crescendo). Do not claim results, architecture or individual contributions that cannot be supported by the corresponding project artifacts.

## 2. Product principles and non-goals

| Principle | Implication |
|---|---|
| Content before spectacle | A recruiter can reach projects, résumé and contact details from first paint. |
| One world | One scene, one prompt bar, one state machine; no mode-hopping. |
| Show, then hand over | The story demonstrates every capability; the sandbox lets the visitor verify it. |
| Real mathematics | Embeddings, ranking, projection and reported metrics come from actual computations. |
| Security by design | The lab runs on an in-memory copy and synthetic fixtures; it never changes the live portfolio data. |
| Static first | No runtime database, external model calls, server functions or arbitrary code execution. |
| Progressive enhancement | The directory remains fully usable without WebGL, scrolling effects or animation. |
| Reproducibility | Corpus, model revision, seeds, configurations and experiment outputs are documented. |
| Honest terminology | Semantic steering is not model activation steering; retrieval alone is not RAG. |

**Non-goals:** a real shell; a hosted LLM or chatbot; a production security product; a general-purpose vector database; a game or flight simulator; a live attack service; a claim that toy experiments prove real-world security.

## 3. Experience specification

### 3.1 Land and prompt bar

First paint is static HTML: name, specialization line, Projects / Résumé / Contact buttons and the directory link. Three short boot lines type (skippable; instant under reduced motion) and then collapse into a **prompt bar** pinned at the top of the page.

```text
LATENT / Har Agam Deep Singh
AI Research · ML Security · Intelligent Systems
[ok] 42 records embedded · all-MiniLM-L6-v2 · PCA 3D      ← real values from manifest
latent> _
```

Boot lines must reflect the actually loaded artifacts. The prompt bar stays available throughout the visit and acts as terminal, search box and command palette (`/` or `Ctrl+K` focuses it). It is a DOM input styled as a terminal: accessible, light, and never a gate.

### 3.2 Autopilot story

Specified in section 0. Implementation notes:

- Each leg is a declarative entry in `story.json`: `{ id, durationWeight, caption, content, sceneState, waypoints }`. The story controller only applies `sceneState`; it owns no logic of its own.
- **Progress `t ∈ [0, 1]` is the scroll position** of a tall track with a sticky canvas. Autopilot advances `t` by calling smooth `scrollTo` at a fixed rate. Wheel and touch events are never intercepted; native scroll scrubs the flight.
- **Flight path:** a Catmull-Rom spline through waypoints derived from real point positions (cluster centroids, flagship records, query positions). The camera position follows the spline at `t`; the look-target is eased separately; banking comes from path curvature, capped low to avoid motion sickness. No camera roll on mobile.
- Leg boundaries trigger `sceneState` changes (preset, steer animation, lab state) and URL hash updates.
- Captions and project cards are real DOM text, so they are readable by screen readers and indexable.
- Interacting with a sandbox control or pressing **Skip** ends the story and enters **Your turn** at the current state.
- The flight is visual travel only. Rankings come from `SpaceState`, never from the camera position.

### 3.3 Your turn (sandbox)

- **Preset chips:** `Research` · `GenAI` · `ML Security` (plus more only when validated). Each chip is a precomputed query preset. Chips replace "guided tours".
- **Steering pad:** one 2D pad. X: Product ↔ Research. Y: General AI ↔ AI Security. Drag the puck or use arrow keys; the ranked list reorders live. A live equation line sits under the pad. Coefficients are shown numerically. Reset returns to `q0`. A third axis (Model-centric ↔ Systems-centric) is Tier 4 and requires validation.
- **Ranked list:** top-k parent projects with scores, always visible next to the scene; this list is the accessible equivalent of the 3D view.
- **Camera:** click a point or list item and the camera flies to it along a short eased path. Orbit and zoom with mouse or touch by default.
- **Free flight (optional, desktop):** a "Fly" toggle enables WASD to move, mouse drag to look, Shift to boost and Q/E for down/up. Movement uses inertia and auto-levels. Pointer lock happens only on an explicit "lock" click; Esc always releases. Keys are never captured while the prompt bar or any control has focus. Flying near a project lights its neighbor edges and offers its card. **Replay tour** restarts the autopilot. Flight moves the camera only and never changes rankings.
- **Lab switch:** a three-state control, `Clean / Poisoned / Defended` (section 3.5).
- **Share:** copy a URL encoding the current state (section 3.6).

### 3.4 Drawer: case study and "Why this?"

Selecting a point or list item opens a side drawer with the case study summary and a link to its full page. A **"Why this?"** tab shows the inspector:

- source text used for embedding; model ID/revision; dimension;
- cosine score for the current query and the steering contribution of each axis;
- original-space nearest neighbors with scores, shown separately from projected distances;
- projection method and explained variance, with the caveat that 3D distance is not ranking distance.

### 3.5 Lab switch (Clean / Poisoned / Defended)

The lab runs inside the same scene, against an **in-memory copy** of the public index plus a fixed synthetic fixture. The live portfolio data is never mutated.

- **Clean:** the normal ranking for the current lab query preset.
- **Poisoned:** fixed, benign, irrelevant synthetic records are added to the copy. They appear as red, differently-shaped points with a "synthetic" label. The ranked list shows rank deltas for displaced real projects.
- **Defended:** the provenance filter is applied. Excluded records are shown crossed out. A metrics card shows contamination, recall and false rejections for this query, next to aggregate offline numbers that are clearly labeled.
- **Reset:** returns to the exact Clean state.

The lab only works with lab query presets that have relevance judgments. If the visitor steers away from a preset, the switch says so instead of showing metrics for unlabeled queries. Some presets must show no change under poisoning; show those honestly. Synthetic records never get routes, case studies or directory entries.

### 3.6 Shareable state

The URL encodes `q` (preset ID), `steer` (two numbers), `lab` (clean/poisoned/defended), `sel` (record ID) and the story beat hash. Example: `/space?q=security&steer=0.4,-0.7&lab=poisoned&sel=devlens`. Parsing uses an allowlist: unknown keys are ignored, numbers are clamped to [-1, 1], and IDs must exist in the manifest. Invalid state falls back to the default.

### 3.7 Directory and mobile

The directory is a first-class experience: project cards, filters by tag/status, lexical search, and stable case-study URLs. It is static HTML and loads without the 3D bundle. On mobile, the story runs over a touch-friendly 2D projection, and the directory and textual lab results are always available. There is no mandatory hover or gesture.

## 4. Content model

Maintain human-authored content as the source of truth. Seed project candidates: Devlens, Jal Drishti, DebateMind, ClauseCraft AI, DropDrive, Sonic Script, BAH 2026 (Imbrium), Carbon Impact, plus hackathon achievements; Crescendo and Horizon as candidates. Confirm titles, status, links and publication permissions before indexing. Do not fabricate missing results.

Aim for 10–15 primary projects at maturity. Each may contain meaningful supporting records (components, experiments, articles, contributions). An eventual 65–120 real records can enrich the space; this is a target, not a quota. Never invent records to fill the scene.

Each project should answer: problem, solution, architecture, personal contribution, key technical decisions, measurable results (or explicit limitations), lessons, repository/demo/paper links. Security-related work should include threat model and evaluation where available. Distinguish shipped, prototype, ongoing and research work.

Example record shape (illustrative):

```ts
type ContentRecord = {
  id: string;
  projectId: string;
  kind: 'project' | 'component' | 'experiment' | 'article' | 'achievement';
  title: string;
  summary: string;
  body: string;
  tags: string[];
  axisLabels: Record<string, 'positive' | 'negative' | 'neutral'>;
  sourceLinks: string[];
  route: string;
  status: 'shipped' | 'prototype' | 'ongoing' | 'research';
};
```

Use stable IDs. Store embedding text separately or generate it deterministically from selected fields. Avoid duplicating project descriptions across child records. Aggregate search results by parent project with a fixed rule (for example best child score) so large projects do not dominate by record count. Show record-level evidence in the drawer.

## 5. System architecture

```text
OFFLINE / LOCAL PYTHON                         STATIC HOST / BROWSER

Verified project content                         Directory HTML (first paint)
          |                                                 |
          v                                                 v
Normalize / validate / split records              Prompt bar + app state machine
          |                                                 |
          v                                                 v
Sentence embeddings (pinned model)               Semantic engine (TypeScript)
          |                                      - cosine ranking, steering
          +--> PCA projection                    - lab copy + policies + metrics
          +--> Contrastive directions                       |
          +--> Lab fixtures + evaluation                    +--> Scene (3D/2D) + story
          v                                                 +--> Drawer + case studies
Versioned static artifacts ---------------------------------+
```

The offline pipeline performs embedding generation, projection fitting, direction estimation and benchmark generation. The browser performs deterministic vector arithmetic, ranking, state updates and visualization on precomputed artifacts. No LLM calls are required. Static assets are public; never export secrets, private résumés, private activation traces or restricted source content.

**One state machine.** All UI is driven by a single typed state:

```ts
type SpaceState = {
  presetId: string;
  steer: [number, number];          // pad coordinates in [-1, 1]
  lab: 'clean' | 'poisoned' | 'defended';
  selectedId: string | null;
  drawerTab: 'case' | 'why';
  storyLeg: string | null;          // null = Your turn (sandbox)
  autopilot: 'playing' | 'paused' | 'off';
  flight: boolean;                  // free flight enabled (Your turn only)
};
```

Story legs, preset chips, the steering pad, the lab switch, prompt commands and URL parameters all produce actions on this state. The scene only renders it.

Separate these concerns:

- `content`: source records and case-study rendering.
- `semantic`: vector math, projection, retrieval, ranking, steering; independent of React/Three.js.
- `lab`: fixture loader, index copy, policies and metrics; pure functions over `semantic`.
- `state`: `SpaceState`, actions, URL serialization.
- `scene`: renders coordinates and camera; never defines semantic truth.
- `story`: leg definitions (data), autoscroll controller and flight-path spline.
- `flight`: optional free-flight controller for Your turn.
- `prompt`: allowlisted command parser that dispatches state actions.
- `ui`: directory, drawer, pad, list, switch, accessible controls.

## 6. ML engine specification

### 6.1 Embedding pipeline

Start with a lightweight open sentence-transformer such as `sentence-transformers/all-MiniLM-L6-v2` (proposed baseline; verify suitability, license and revision). Record model ID, revision, embedding dimension and preprocessing. L2-normalize nonzero vectors; reject invalid records and dimension mismatches. Use consistent preprocessing across index and query. Do not embed private data.

### 6.2 Projection

Use **PCA for the 3D (and mobile 2D) projection** because it is linear and gives a consistent mapping of semantic directions. For fitted mean `mu` and components `W` (3 × D):

```text
project(x) = W @ (x - mu)
project_direction(v) = W @ v
```

Apply the same visual scale/offset to every point and query position. Report explained variance and neighborhood preservation. Do not rank by projected distance. UMAP is a Tier 4 alternative only, with a fixed seed and a note that its geometry does not support straight-line directions.

### 6.3 Contrastive semantic steering (2D pad)

For each axis, collect independently labeled positive and negative records or curated anchor texts in balanced groups, and document membership.

```text
v_research = normalize(mean(E_research) - mean(E_product))
v_security = normalize(mean(E_security) - mean(E_general_ai))

z = q0 + s1 * a * v_research + s2 * b * v_security     # (a, b) = pad position in [-1, 1]
q = normalize(z)
score_i = dot(q, E_i)          # cosine similarity for normalized vectors
position = project(q)
```

`q0` is the selected preset vector. `s1, s2` are calibrated strength multipliers. Reset returns to `q0`. Handle zero-norm vectors. Validate each axis with held-out anchor queries or leave-one-project-out checks, and check the correlation between the two axes. If an axis is unstable, disable it or label it experimental. Cosine similarities are scores, not probabilities.

### 6.4 Retrieval and search

Exact cosine top-k over the small corpus, deterministic tie-breaking, parent aggregation. No vector database or ANN index. The prompt bar's free-text `search` is **lexical** and labeled as such; semantic search uses the precomputed presets. Browser-local semantic query embedding is Tier 4, with parity checks.

### 6.5 Evaluation of the embedding experience

- PCA explained variance; top-k neighbor overlap or trustworthiness with a valid k.
- Held-out ranking checks per steering axis; manual relevance judgments for representative queries.
- Original-space versus projected neighborhood comparison.
- Reproducibility: input hash, deterministic order, seeds, model and dependency revisions.
- Offline/browser parity tests for projection, normalization, dot products and ranking.

Report actual values only after running the pipeline. Previews with fake values must say "illustrative" and must not ship.

## 7. ML security laboratory

### 7.1 Threat model and scope

The lab demonstrates integrity failures in semantic retrieval, not compromise of the deployed website. An untrusted source contributes benign but irrelevant synthetic records that can be retrieved for a legitimate query. The protected asset is the integrity of the ranking. The adversary is a source of untrusted documents. It has no access to user accounts, real systems, secrets, code execution or production data.

The lab operates on an **in-memory copy** of the public index plus a separate public fixture file containing synthetic records, owner-provided relevance judgments for lab presets, provenance labels and experiment IDs. Never generate or distribute operational jailbreaks, malicious instructions, targeted poisoning payloads or real exploit material. No generation system is present, so do not describe this as end-to-end RAG manipulation.

### 7.2 Experiment A — corpus contamination (required)

- Same embedding model, PCA basis and ranking engine as the sandbox.
- A small, fixed set of benign, irrelevant synthetic records, evaluated offline, chosen so that some presets are affected and some are not.
- One fixture scenario includes a **relevant but unverified** synthetic record (for example a fictional third-party write-up of a real project) so that the defense visibly pays a recall cost.
- Visitor path: pick a lab preset, then Clean → Poisoned → Defended → Reset, inspecting scores, provenance and metrics at each step.

### 7.3 Defensive policy

| Policy | Purpose | Caveat |
|---|---|---|
| Dense baseline | Clean and contaminated rankings | Similarity is not a trust signal. |
| Provenance-aware filtering (MVP) | Restrict eligible records to verified sources | Assumes trustworthy labels; not a poisoning detector. Client-side filtering is not an access-control boundary. |
| Hybrid lexical + dense (Tier 4) | Compare ranking stability | Does not inherently prevent contamination. |
| Anomaly scoring (Tier 4) | Explore outliers | Plausible contamination may not be anomalous. |

Do not claim cryptographic verification unless it is implemented.

### 7.4 Metrics and experiment validity

Use fixed labeled query–document relevance pairs, split into development and held-out sets where the sample size allows. Keep model, k, corpus configuration and tie-breaking consistent across policies. Report denominators, sample counts and settings.

| Metric | Definition |
|---|---|
| Contamination hit rate@k | Fraction of evaluated queries with at least one synthetic untrusted record in the top k. |
| Contaminated share@k | Fraction of top-k slots occupied by synthetic untrusted records. |
| Recall@k | Retrieved relevant records divided by all relevant records for the query. |
| nDCG@k | Optional ranking quality using documented judgments. |
| Clean utility retention | Defended clean recall relative to the clean baseline; N/A when the baseline is zero. |
| False rejection rate | Fraction of legitimate records excluded by the policy. |

A policy that rejects everything is not a defense. Keep claims scoped to the toy corpus. Per-query interactive results and aggregate offline results are labeled separately.

**Acceptance gate:** in-browser rankings and metrics match offline reference outputs; each lab preset shows a real observed change or honestly reports none; assumptions are visible; reset restores the exact initial state; no lab operation mutates portfolio data or makes a network request.

### 7.5 Activation steering inspector (Tier 4)

A separate drawer tab using actual, publication-safe Crescendo artifacts if available: layer/model metadata, steering coefficient, aggregate refusal/safety metrics and benign utility. Sanitized summaries only. Sentence embeddings and model activations are labeled as distinct. Not advertised until verified.

### 7.6 Website security requirements

The prompt bar accepts only parsed allowlisted commands with typed arguments. No `eval`, `new Function`, arbitrary shell, unrestricted HTML rendering or arbitrary URL navigation. Input is rendered as text. URL state is parsed with an allowlist and clamped (section 3.6). External links are restricted to safe schemes; Markdown rendering is sanitized. Dependencies are pinned with a lockfile and checked for advisories; configure a CSP and static-host security headers; test that the production app contacts no unknown services.

## 8. Prompt commands

Commands are a keyboard shortcut to the same actions as the visible buttons. Nothing is reachable only through the prompt.

| Command | Action |
|---|---|
| `help` | List commands and keyboard shortcuts. |
| `whoami` | Owner profile. |
| `projects` / `ls` | Open the directory. |
| `open <id>` | Select a record and open its drawer. |
| `resume` | Open the public résumé. |
| `contact` | Show contact links. |
| `search <text>` | Lexical search (labeled lexical). |
| `ask <preset>` | Run a semantic preset (`research`, `genai`, `security`). |
| `steer <x> <y>` | Set the pad position, clamped to [-1, 1]. |
| `lab clean\|poison\|defend` | Set the lab switch. |
| `tour` | Replay the autopilot from the start. |
| `fly` | Toggle free flight (Your turn, desktop only). |
| `reset` | Reset Space state. |
| `share` | Copy the state URL. |
| `clear` | Clear prompt output. |

Provide autocomplete, history, aliases and helpful errors for unknown commands. Never claim real shell execution.

## 9. Technical stack and deployment

| Layer | Choice |
|---|---|
| Application | React + TypeScript + Vite; npm with committed lockfile |
| Styling | CSS variables with shared design tokens (Tailwind optional) |
| Prompt bar | DOM input styled as a terminal (no xterm.js) |
| Rendering | Three.js, React Three Fiber, drei |
| Camera / motion | Catmull-Rom flight spline (`THREE.CatmullRomCurve3`) + small eased look-target controller; no Theatre.js |
| Story | Tall scroll track + sticky canvas; autopilot via smooth `scrollTo`; no wheel interception or scroll-jacking library |
| Free flight | Small custom controller (inertia, auto-level); drei `PointerLockControls` only on explicit lock |
| Effects | Minimal `@react-three/postprocessing`, disabled on low-end devices |
| State | Single `SpaceState` with a reducer; a small store only if needed |
| Offline ML | Python, sentence-transformers, NumPy, scikit-learn |
| Search | Pure TypeScript cosine ranking; lightweight lexical index |
| Tests | Vitest, pytest, Playwright |
| Hosting | Cloudflare Pages primary; Vercel static alternative |

Check compatibility and licensing before locking versions. No paid API or runtime inference.

### Suggested repository structure

```text
latent/
├── docs/            # this brief, decisions.md, STATUS.md
├── content/         # projects/, records.json, queries.json
├── ml/              # build_index.py, evaluate_*.py, fixtures/, tests/, config.yaml
├── public/
│   ├── data/        # generated public artifacts
│   ├── resume.pdf   # publication-approved
│   └── _headers
├── src/
│   ├── engine/      # semantic/, lab/  (pure TS, no React)
│   ├── state/       # SpaceState, reducer, URL codec
│   ├── features/    # directory/, prompt/, space/, story/, drawer/
│   ├── scene/
│   └── styles/
└── package.json / package-lock.json / vite.config.ts
```

This is a proposal; do not scaffold empty modules.

### Artifact contract

| Artifact | Contents |
|---|---|
| `manifest.json` | Schema version, corpus hash, model revision, dimensions, seeds, artifact paths |
| `records.json` | Stable public IDs, summaries, parent IDs, routes |
| `embeddings.json` | Normalized vectors keyed by record ID |
| `projection.json` | PCA mean, components, scale, 3D and 2D coordinates, explained variance |
| `steering.json` | Two axis vectors, strength multipliers, labels, validation metadata |
| `queries.json` | Preset IDs, text and embeddings; flag for lab presets |
| `lab-fixtures.json` | Synthetic records, vectors, relevance judgments, provenance labels |
| `evaluation.json` | Measured metrics, configurations, sample counts, limitations, run metadata |
| `story.json` | Leg IDs, duration weights, captions, content refs, target `SpaceState` and flight waypoints per leg |

Version the artifacts together; validate dimensions, finite numbers, IDs, hashes and schema at build time. If artifacts fail to load, fall back to the directory. Never silently combine incompatible artifacts.

### Deployment workflow

1. Deploy the directory shell early.
2. Generate artifacts locally with pinned Python dependencies; commit public artifacts and reproducibility instructions.
3. CI: schema validation, unit tests, production build.
4. Static host serves `dist/`; configure route refreshes, metadata, sitemap and robots; prerender case-study pages.
5. Verify live routes, headers, caching and WebGL fallback.

## 10. Design system

**Art direction:** an editorial research instrument inside a cinematic, mathematical environment. Restrained scientific visualization, TRON-like geometry, understated sci-fi interfaces. Avoid planets, spaceship controls, generic hacker aesthetics and excessive glitch effects.

| Token | Value | Purpose |
|---|---|---|
| Void | `#07090E` | Main background |
| Surface | `#18232E` | Prompt bar, drawer, pad, panels |
| Text | `#E5E9ED` | Primary content |
| Semantic | `#8DE4D0` | Active query, normal nodes, neighbor edges |
| Research | `#B5A1E5` | Research axis and metadata |
| Security | `#E4B478` | Security axis and metadata |
| Contamination | `#F27373` | Synthetic untrusted records (also a distinct shape) |
| Defense | `#94B8E1` | Defended state and excluded markers |

Geist or Space Grotesk for interface/display, JetBrains Mono for prompt, equation, metrics and labels, a readable sans-serif for body. Validate contrast in rendered contexts. Color always comes with text, icon or shape.

**Signature moments** (where the polish budget goes):

1. **Launch:** boot lines dissolve and their characters settle into the real point positions; the camera launches into the cloud. Decorative particles fade out and are never mistaken for records.
2. **The flight:** smooth, banked autopilot through real clusters; slows at each flagship; feels like gliding through data, not piloting a ship.
3. **Neighbor edges:** passing or hovering a point draws thin lines to its real original-space top-3 neighbors.
4. **Live equation:** the steering equation under the pad updates numerically as the puck moves.
5. **Displacement:** in Break, red records streak in and a real project slides down the list with a ↓ arrow.

No cockpit or spaceship HUD. Motion is purposeful: eased camera moves, capped speed and banking, quiet ambient drift, no autoplay audio, no aggressive bloom, no depth-of-field over labels, no flashing. Prototype the land, map, steer and break beats as static mockups before animation work.

## 11. Performance and accessibility budgets

Targets, not measured results:

- Name, directory, résumé and contact are available without downloading the 3D engine. LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, with device/network recorded.
- Initial compressed JS ≤ 200 KB; scene, artifacts and lab lazy-loaded.
- 60 FPS desktop target; lower-effects or 2D path on constrained devices.
- Keyboard-only operation (pad responds to arrow keys; switch is a radio group), visible focus, labeled controls, logical order, browser back across legs and drawer, reduced motion.
- Autopilot has a visible Pause control from its first second (WCAG 2.2.2: auto-moving content longer than 5 s must be pausable). It never starts under `prefers-reduced-motion`.
- Motion comfort: capped flight speed and banking, no roll on mobile, no sudden cuts.
- WebGL failure, context loss or missing artifacts fall back to the directory. No canvas focus trap.
- Test mobile portrait, desktop, touch, reduced motion and screen readers. Target WCAG 2.2 AA practices without claiming conformance until audited.

## 12. Implementation phases and release gates

Build in vertical slices. Release whenever a tier is stable.

### Tier 1 — Professional foundation

**Phase 0: Content and repo setup**

- [ ] Confirm public project list, résumé and contact information.
- [ ] Initialize React/TypeScript/Vite, lockfile, CI and deployment.
- [ ] Define the content schema and write three strong case studies.
- [ ] Implement design tokens and responsive layout.

**Phase 1: Directory + land + prompt bar**

- [ ] Directory, case-study routes, résumé and contact.
- [ ] Land screen with boot lines collapsing into the prompt bar; core commands (`help`, `whoami`, `projects`, `open`, `resume`, `contact`, `search`, `clear`).
- [ ] Metadata, link previews and performance checks.

**Gate 1:** a live link is application-ready. A visitor understands the owner immediately and can open any project without 3D or commands. No broken routes or placeholder claims.

### Tier 2 — Semantic sandbox

**Phase 2: Offline ML and browser engine**

- [ ] Embeddings, PCA (3D and 2D), two steering axes and query presets.
- [ ] Held-out validation of neighborhoods and axes; limitations recorded.
- [ ] Versioned artifacts; TypeScript parity tests for projection, normalization and ranking.
- [ ] `SpaceState` reducer and URL codec with tests, independent of Three.js.

**Phase 3: Space sandbox**

- [ ] Real projected points, labels, neighbor edges, selection and camera easing.
- [ ] Preset chips, 2D steering pad with live equation, ranked list.
- [ ] Drawer with case study and "Why this?" inspector.
- [ ] Mobile 2D view; directory fallback on failure.

**Gate 2:** scores and geometry come from real artifacts; rankings match the offline engine; steering is tested; every scene action has a non-3D equivalent; no RAG or activation-steering claims.

### Tier 3 — Flagship release

**Phase 4: Lab switch**

- [ ] Synthetic fixture, relevance judgments and the "relevant but unverified" scenario.
- [ ] In-memory index copy; Clean / Poisoned / Defended with rank deltas and metrics card.
- [ ] Offline evaluation; in-browser metrics match reference outputs.
- [ ] Tests for isolation, exact reset and no network requests.

**Phase 5: Autopilot story, Your turn and polish**

- [ ] `story.json` legs (Launch → Highlights) driving `SpaceState`; flagship cards and highlights content.
- [ ] Autoscroll controller (scroll = progress), flight spline from real waypoints, pause/resume on input, Pause/Skip controls, leg hashes.
- [ ] Your turn hand-off; optional desktop free flight (`fly` toggle, inertia, auto-level, safe key capture, Esc release); Replay tour.
- [ ] Share URL and `share` command.
- [ ] Signature moments (section 10), reduced-motion crossfades, motion-comfort caps, real-device tuning.
- [ ] Keyboard, performance and security checks; publish LATENT's own case study.

**Gate 3:** a first-time visitor who touches nothing sees the owner's identity within 10 s, the flagship work, and a real retrieval failure with its measured defense within about 70 s, ending at Your turn by about 90 s. Pause, Skip, Résumé and Contact work at every moment. Free flight never captures keys from inputs and always releases on Esc. The lab is clearly synthetic and isolated. The portfolio stays useful with advanced features disabled.

### Tier 4 — Optional extensions (after launch)

- [ ] Third steering axis, after validation.
- [ ] PCA/UMAP comparison with neighborhood-preservation metrics.
- [ ] Browser-local semantic query embedding with parity checks.
- [ ] Query-sensitivity demo, hybrid ranking and anomaly-scoring baselines.
- [ ] Activation steering inspector from publication-safe Crescendo artifacts.
- [ ] Touch free flight (virtual joystick) on mobile.

**Cutline:** ship Tier 1, then Tier 2 (preset chips act as the guided entry). In Tier 3, the order is: lab switch → autopilot story → Your turn free flight → polish effects. Tier 4 never blocks launch.

## 13. Testing strategy

| Area | Required checks |
|---|---|
| Offline artifacts | Schema, reproducibility, finite vectors, dimensions, nonzero norms, stable IDs and routes |
| Vector engine | Normalization, cosine, projected direction, tie-breaking, rank parity, reset |
| Steering | Held-out behavior, axis correlation, clamping, no invalid coordinates |
| State + URL | Reducer transitions, URL round-trip, allowlist, clamping, invalid-input fallback |
| Story | Each leg yields its declared state; scroll ↔ progress mapping; pause on input and resume after idle; Pause/Skip; back; deep link to a leg; no autopilot under reduced motion |
| Flight | Camera spline stays finite and inside bounds; free flight ignores keys while inputs are focused; Esc releases pointer lock; flight never changes rankings |
| Prompt | Allowlist, malformed input, injection rendered as text, help accuracy, parity with buttons |
| Lab | Clean/poisoned/defended metrics vs. reference outputs, exact reset, no mutation, no network |
| UI | Directory without WebGL, drawer focus restore, keyboard pad and switch, touch, mobile 2D |
| Deployment | Deep-link refresh, metadata, CSP, production build |

## 14. Risks and decisions

| Risk | Mitigation |
|---|---|
| Recruiters never discover the lab | The autopilot shows Break and Defend by default within about 70 seconds. |
| Autopilot feels like a forced video | Scroll scrubs it, any input pauses it, Pause/Skip always visible, résumé/contact always one click away. |
| Motion sickness | Capped speed and banking, no roll on mobile, no autopilot under reduced motion. |
| Recruiters abandon the terminal | The terminal is a three-line intro and an optional prompt bar, never a gate. |
| Portfolio becomes a game | Flight controls exist only in Your turn and are optional; no cockpit HUD; case studies remain the core. |
| Flight performance on weak devices | Distance-based label culling and point LOD; 2D path with lighter quality on mobile. |
| Embedding space is sparse or misleading | Real supporting records, original-space ranking, visible projection caveats. |
| Steering axes overfit | Held-out anchors; disable weak axes; third axis deferred. |
| Lab on the real index is mistaken for real compromise | In-memory copy, synthetic label and distinct shape on red records, caption stating the threat model. |
| Security demo overclaims | Synthetic fixtures, explicit threat model, measured metrics, no RAG claims. |
| Provenance defense assumes perfect labels | Relevant-but-unverified scenario shows false rejection. |
| Static deployment leaks private material | Public-only artifact review and secret scanning. |
| Scope grows | Tier gates and cutline; Tier 4 after launch. |

## 15. Definition of success

- A recruiter understands the owner's expertise within ten seconds and reaches the résumé in one click.
- A visitor who does nothing is flown through the owner's work and sees a real retrieval failure and its defense within about 70 seconds.
- An ML reviewer can open "Why this?" and trace any score to real embeddings and the steering equation.
- An ML security reviewer can reproduce the lab results and discuss the provenance assumption and its recall cost.
- Anyone can share the exact state they are looking at with one URL.

Validate these with real reviewers rather than claiming them in advance.

> LATENT is a static, steerable semantic portfolio that attacks and defends itself. It uses real embeddings to map research and engineering work, and shows measured retrieval failures and defensive trade-offs without a live backend.

## 16. Development handoff

Start with Phase 0 and Phase 1. Do not spend early sessions on the flight, transitions, post-processing or command count; the autopilot depends on the engine, sandbox and lab being real first. Before implementing an experiment, confirm its dataset, labels, metrics and trust assumptions. Before implementing a visual feature, confirm what data or state it represents. Before calling a feature complete, verify its gate.

### Initial tasks

1. Create the repository with this brief, `docs/decisions.md` and `docs/STATUS.md`.
2. Scaffold Vite + React + TypeScript with npm, tests and static deployment.
3. Write three evidence-backed case studies (Devlens, Crescendo if publishable, one more confirmed project).
4. Build the directory, land screen and prompt bar.
5. Add the offline index generator and the pure TypeScript engine plus `SpaceState` once the schema is stable.

### Technical reading

- Sentence Transformers: https://www.sbert.net/
- scikit-learn PCA: https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.PCA.html
- UMAP: https://umap-learn.readthedocs.io/
- Contrastive Activation Addition: https://arxiv.org/abs/2312.06681 (inspiration for semantic directions; not evidence that this portfolio steers an LLM)
- Poisoning Retrieval Corpora by Injecting Adversarial Passages: https://arxiv.org/abs/2310.19156
- React Three Fiber: https://r3f.docs.pmnd.rs/

Verify versions and paper metadata during development. No experiments have been run as part of this brief.

---

*Source basis: the owner's July 2026 `portfolio_project_brief.md`, the council verdict, the v2.0 brief and the 10 December 2026 flow review. LATENT is the working name; confirm final branding and public content before launch.*
