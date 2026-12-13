# Avyakt — Technical design

**Updated:** 2026-12-10. Product context: `idea.md`. Build order: `implementation.md`.

> **2026-12-12: the launch site is the film.** The owner replaced the dots (embedding map, autopilot story, lab) with a cinematic film through three worlds, plus `/fly`. Approved design: `docs/superpowers/specs/2026-12-12-film-site-design.md`. Where this document disagrees, the design wins; the full rewrite of this file is a Phase F5 task.


## 1. Constraints

- **Static first.** No runtime backend, database, server functions or paid inference. Everything heavy is computed offline and shipped as versioned static artifacts. The one allowed third-party runtime call is the Work with me form submission to Web3Forms (§6.4).
- **Smooth by requirement.** Performance and frame rate are gates, not polish (§10).
- **Real maths.** Every point, score and metric on screen comes from a computed artifact. Illustrative values never ship.
- **Progressive enhancement.** Name, Directory, case studies, résumé and contact work as plain HTML without the 3D bundle.
- **Isolation.** The security lab never mutates portfolio data and never makes network requests.

## 2. Architecture

```text
OFFLINE (Python, local)                         STATIC SITE (browser)

content/*.md (human-authored)                   Prerendered HTML: home, Directory, case studies
        │                                               │  (first paint, no 3D)
        ▼                                               ▼
validate + split into records                   App shell: prompt bar + SpaceState reducer
        │                                               │
        ▼                                               ▼
sentence embeddings (pinned model)              engine/semantic (pure TS): cosine, steering, aggregation
        ├─► PCA 3D + 2D                          engine/lab (pure TS): index copy, policies, metrics
        ├─► steering directions                          │
        ├─► query presets                                ├─► scene (R3F): points, camera, flight spline
        ├─► lab fixtures + evaluation                    ├─► story: legs → SpaceState, autoscroll
        ▼                                               ├─► drawer: case study + "Why this?"
public/data/*.json  ───────────────────────────►└─► directory / mobile 2D
```

### Module boundaries

| Module | Owns | Must not |
|---|---|---|
| `content/` | Source records and case-study text | Contain generated data |
| `ml/` | Embeddings, projection, directions, fixtures, evaluation | Run at runtime |
| `src/engine/semantic` | Vector maths, ranking, steering, aggregation | Import React or Three |
| `src/engine/lab` | Index copy, poisoning, provenance policy, metrics | Mutate the live index; touch the network |
| `src/state` | `SpaceState`, actions, reducer, URL codec | Contain rendering logic |
| `src/features/story` | Leg data, autoscroll controller, flight spline | Own any logic beyond setting state |
| `src/features/flight` | Optional free flight (Your turn) | Change rankings |
| `src/scene` | Rendering points, camera, labels | Define semantic truth |
| `src/features/prompt` | Allowlisted command parser → actions | Execute anything else |
| `src/features/directory`, `drawer`, `ui` | Accessible DOM UI | Depend on WebGL |

## 3. State model

One typed state drives everything. Story legs, presets, the pad, the lab switch, prompt commands and URL parameters all dispatch actions on it.

```ts
type SpaceState = {
  presetId: string;                       // precomputed query preset
  steer: [number, number];                // pad position, each in [-1, 1]
  lab: 'clean' | 'poisoned' | 'defended';
  selectedId: string | null;
  drawerTab: 'case' | 'why';
  storyLeg: string | null;                // null = Your turn
  autopilot: 'playing' | 'paused' | 'off';
  flight: boolean;                        // free flight (Your turn, desktop)
};
```

**URL codec:** `?q=<preset>&steer=<x>,<y>&lab=<state>&sel=<id>#leg-<id>`. Allowlist parse: unknown keys ignored, numbers clamped to [-1, 1], IDs must exist in the manifest, anything invalid falls back to defaults.

## 4. ML pipeline (offline)

### 4.1 Records and embeddings

- Records come from `content/projects/*.md`: one `project` record (title, one-liner, tags) plus one `section` record per `## ` section of the case study. IDs: `<project>` and `<project>/<section-slug>`. Markdown is flattened to plain text deterministically (`ml/avyakt_ml/records.py`), capped at 1,200 characters.
- Model: `sentence-transformers/all-MiniLM-L6-v2`, Apache-2.0, pinned at revision `1110a243fdf4706b3f48f1d95db1a4f5529b4d41`, 384 dimensions, CPU, deterministic torch settings. Recorded in `manifest.json`. Every float in `public/data` is rounded to 6 decimals and JSON is written with sorted keys, so rebuilds are byte-identical.
- L2-normalise; reject zero vectors, NaN and dimension mismatches.
- Search results aggregate by parent project (best child score) so big projects cannot dominate by record count.

### 4.2 Projection

PCA, fitted once, gives 3D (desktop) and 2D (mobile) coordinates.

```text
project(x)           = W @ (x - mu)        # W: 3×D (or 2×D)
project_direction(v) = W @ v
```

Report explained variance and top-k neighbour overlap. Ranking always uses the original space, never projected distance. UMAP is an optional later extension.

### 4.3 Steering (2D pad)

```text
v_research = normalize(mean(E_research) - mean(E_product))
v_security = normalize(mean(E_security) - mean(E_general))
q = normalize(q0 + s1·a·v_research + s2·b·v_security)     # (a, b) = pad position
score_i = dot(q, E_i)
```

Anchor groups are defined in `content/axes.yaml`. **Security** uses the owner's Build/Break split (break records positive, build negative), validated leave-one-project-out. **Research** has no project-level label, so it is built from short anchor phrases (6 per side) and validated on held-out phrases (2 per side) that never build the axis. An axis is `enabled` at ≥75% validation accuracy and labelled `experimental` when validated on fewer than 10 checks. Strength s1 = s2 = 0.6. Scores are cosine similarities, not probabilities.

### 4.4 Query presets

Precomputed natural-language presets in `content/queries.yaml` (agent security, voice AI, network defence, multi-agent, generative design, model internals); each stores its vector and its top parents (best child per project) for browser parity tests. Free text in the prompt bar is **lexical** search and labelled as such. Browser-local semantic query embedding is a later extension.

## 5. Security lab

### 5.1 Threat model

Integrity of retrieval, not compromise of the site. An untrusted source contributes benign, irrelevant synthetic records that get retrieved for a legitimate query. No generation step exists, so this is not described as end-to-end RAG manipulation. No operational jailbreaks or real exploit payloads are shipped.

### 5.2 Mechanics

- In-memory **copy** of the public index plus `lab-fixtures.json` (synthetic records, provenance labels, owner-provided relevance judgments for lab presets).
- One fixture is **relevant but unverified**, so the defence visibly loses recall.
- States: `clean` → `poisoned` (fixtures added) → `defended` (provenance filter). Reset restores the exact clean state.
- Metrics only for presets with judgments; otherwise the UI says so.

### 5.3 Metrics

| Metric | Definition |
|---|---|
| Contamination hit rate@k | Share of evaluated queries with ≥1 synthetic record in top k |
| Contaminated share@k | Share of top-k slots held by synthetic records |
| Recall@k | Relevant retrieved / all relevant |
| Clean utility retention | Defended recall relative to clean baseline (N/A when baseline is 0) |
| False rejection rate | Legitimate records excluded by the policy |

Metric details as built: items are projects (best child) plus each fixture; contamination counts `untrusted` fixtures only; the relevant set is the judged projects, plus judged fixtures once the index is poisoned (so the defence visibly loses the unverified one); false rejection rate = legitimate records removed by the policy / (records + legitimate fixtures). Metrics are taken at the pad centre for the reference.

In-browser numbers must match offline reference outputs. Per-query results and aggregate offline results are labelled separately.

## 6. Experience mechanics

### 6.1 Autopilot

- Tall scroll track with a sticky canvas. Progress `t ∈ [0,1]` = scroll position. Autopilot advances it with smooth `scrollTo`; wheel/touch are never intercepted.
- Camera follows a Catmull-Rom spline through waypoints derived from real coordinates (cluster centroids, flagships, query positions). Look-target eased separately. Speed and banking capped; no roll on mobile.
- Leg boundaries set `SpaceState` and the URL hash. Captions and cards are DOM text.
- Input pauses; ~4 s idle resumes unless paused. Reduced motion: no autopilot, crossfades.

### 6.2 Free flight (Your turn, desktop)

WASD move, drag look, Shift boost, Q/E down/up, Esc exit. Inertia (~250 ms in, ~600 ms out), auto-level. Pointer lock only on explicit click. Keys ignored while any input has focus. Camera only; never changes rankings.

### 6.3 Prompt commands

`help`, `whoami`, `work`, `open <id>`, `resume [genai|mlsec]`, `contact`, `hire` (opens Work with me), `search <text>` (lexical), `recall <preset>`, `steer <x> <y>`, `lab clean|poison|defend`, `tour`, `fly`, `share`, `reset`, `clear`. Parsed against an allowlist with typed arguments; every command has a visible button equivalent.

### 6.4 Work with me form

- Fields and copy: `idea.md` §5. Rendered as plain HTML (works without the 3D bundle); also opens as a drawer in Space.
- Access key: env var `PUBLIC_WEB3FORMS_KEY` (local `.env`, git-ignored; template `.env.example`; production value set in Cloudflare Pages → Settings → Environment variables). Build fails with a clear message if it is empty in production.
- Client-side validation (required fields, email format, 20–2000 chars), then `POST` JSON to `https://api.web3forms.com/submit` with the public access key. The key is public by design; the destination inbox is configured in the Web3Forms dashboard, never in code.
- Spam: hidden honeypot field + minimum fill time (≥3 s) + Web3Forms' own filtering. hCaptcha only if spam appears. These checks run in the browser, and the access key is public, so a script can POST to Web3Forms directly; they stop naive bots only. If spam appears, enable Web3Forms' allowed-domain setting or captcha.
- Without JavaScript the form is inert: `method="post"` and a disabled submit button that only the script enables, so typed details can never land in a URL; a `<noscript>` note gives the email address.
- Input is normalised before validation: control and invisible format characters (zero-width, bidi overrides) are stripped; the phone needs at least 6 digits; the email may not contain separators, quotes or brackets.
- States: idle → sending → sent (only on a success response) → error (plain message + the email address to write to directly). No optimistic "sent".
- CSP: `connect-src` allows only self and `api.web3forms.com`. The form is the only network write on the site.

## 7. Stack

| Layer | Choice | Why |
|---|---|---|
| Site framework | **Astro 7 + React 19 islands** (latest stable at scaffold time) | Ships zero JS for static pages, so first paint is plain HTML (best LCP). The 3D scene is one React island hydrated `client:only` after first paint, so the frame loop is pure React Three Fiber with no framework overhead. Case studies are prerendered pages with real URLs. |
| Language | TypeScript (strict) | |
| 3D | Three.js via React Three Fiber + drei; instanced points | One draw call for all points; smooth at 60 FPS |
| Camera / flight | `THREE.CatmullRomCurve3` + small eased controller; custom free-flight controller | No Theatre.js; deterministic |
| Smooth scroll | Native scroll + `requestAnimationFrame` sampling of scroll position (no scroll-jacking library) | Autoscroll uses `scrollTo`; camera reads progress each frame |
| Styling | CSS custom properties (tokens) + scoped component CSS | No runtime CSS-in-JS |
| Fonts | Domitian (400, 400 italic, 700; SIL OFL; WOFF2 subsets in `src/styles/fonts/`, roman preloaded) + JetBrains Mono (400, @fontsource) for labels and data (owner, 2026-12-12: the film's type) | The film's Palatino-style serif on every platform (Android has no Palatino); mono as the film's caption face |
| Offline ML | Python 3.12 (`ml/.venv`), NumPy (PCA and maths), PyYAML, jsonschema; sentence-transformers + torch CPU only for the embedding step | |
| Tests | Vitest (engine, state), Playwright + axe (E2E, a11y, timing), pytest (ML) | |
| Hosting | **Cloudflare Pages** (Git integration) with custom domain **haragam.me** | Builds on every push to `main`; preview URL per PR; static global CDN, no running machine; `_headers` for CSP. Build: `npm run build`, output `dist/`. |
| Form delivery | **Web3Forms** → owner's email | Free, no backend |

## 8. Artifacts (`public/data/`)

| File | Contents |
|---|---|
| `manifest.json` | Schema version, model (id, revision, dim), corpus hash, decimals, counts, SHA-256 of every other file |
| `records.json` | id, parent, kind (project/section), title, heading, side, domain, flagship, route, text |
| `embeddings.json` | Normalised vectors by record ID |
| `projection.json` | PCA mean, components, scale, 3D and 2D coordinates, explained variance |
| `steering.json` | Axis vectors, strengths, labels, validation metadata |
| `queries.json` | Presets: ID, text, vector, `lab` flag |
| `lab-fixtures.json` | k, policy (`verified-only`), synthetic fixtures (id `lab/<slug>`, provenance `untrusted`/`unverified`, text, vector), owner-approved judgments per lab preset |
| `evaluation.json` | Measured projection, steering and lab metrics with settings and sample counts |
| `story.json` *(Phase 7)* | Legs: ID, duration weight, captions, content refs, target `SpaceState`, waypoints |

Browser parity reference: `tests/fixtures/parity.json` (from `ml/parity_fixture.py`), steered rankings and projected query points for every preset at 27 pad positions, computed from the committed (rounded) files.

Validated at build time by `ml/avyakt_ml/schema.py`: JSON Schema per file, finite numbers, dimensions, unit vectors, matching IDs across files, and every manifest hash. pytest re-checks the committed files against the manifest and the current content (corpus hash). If artifacts fail to load, the site falls back to the Directory.

## 9. Web security

No `eval`, `new Function`, raw HTML from content, or arbitrary navigation. Prompt input rendered as text. External links restricted to `https:` and `mailto:`. Sanitised Markdown. Lockfile, dependency audit in CI, CSP and security headers (`_headers`); fonts self-hosted; the only third-party runtime request is the form `POST` to Web3Forms. Form input is never rendered back as HTML. Public artifacts reviewed for private data before each deploy.

## 10. Budgets

- LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (record device and network).
- Initial JS ≤ 200 KB compressed; scene, artifacts and lab lazy-loaded after first paint.
- **60 FPS** on the reference laptop during the whole autopilot (no frame > 50 ms after the scene is loaded); measured with a Playwright trace. Reduced effects or 2D on weak devices, chosen automatically from a short frame-time probe.
- No layout shift or jank on the first scroll; scene work stays off the main thread's critical path (artifacts parsed once, typed arrays, instanced rendering).
- Keyboard-only operation, visible focus, Pause from the first second (WCAG 2.2.2), reduced motion respected, no focus traps, WCAG 2.2 AA practices.

## 11. Repository layout (target)

```text
/            CLAUDE.md, package.json, lockfile, astro.config.mjs
resume/      source résumé PDFs (owner-maintained)
content/     projects/*.md, queries.yaml, lab/
ml/          build_index.py, evaluate_*.py, fixtures/, tests/, requirements.txt
public/      data/ (generated), resume-genai.pdf, resume-mlsec.pdf, fonts/, _headers
src/         pages/ (Astro routes), engine/{semantic,lab}, state/, scene/, features/{directory,prompt,story,flight,drawer,lab,hire}, ui/, styles/
tests/e2e/   Playwright specs
docs/        this documentation
```
