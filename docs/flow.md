# Flow

**Status:** planned. No code exists yet; this describes the intended flow from `technical.md`. Update it when Phase 1 scaffolds the repo and whenever an entry point or data path changes.

## Entry points

| Entry | What loads |
|---|---|
| `/` | Prerendered home (name, headline, CTAs). Scene, artifacts and story lazy-load after first paint. |
| `/work` | Directory: all projects, filters, lexical search. No 3D. |
| `/work/<id>` | Prerendered case study. |
| `/?q=&steer=&lab=&sel=#leg-<id>` | Home with state restored from the URL (allowlisted). |
| `/resume-genai.pdf`, `/resume-mlsec.pdf` | Public résumés (copied from `resume/`). |
| `/work-with-me` | Freelance form; `POST` to Web3Forms → owner's email. Also opens as a drawer in Space. |

## Build-time data flow

`content/*.md` → `ml/build_index.py` → `public/data/*.json` (+ `manifest.json`) → schema validation in CI → static build.

## Runtime flow

1. HTML paints (home or Directory).
2. App shell hydrates the prompt bar and `SpaceState` (from URL or defaults).
3. Scene bundle + artifacts load; on failure → Directory.
4. Autopilot (story) dispatches leg states; the scene renders `SpaceState`.
5. Visitor input pauses autopilot; controls and commands dispatch the same actions.
6. Lab actions operate on an in-memory index copy only.
