# Avyakt — Har Agam Deep Singh's portfolio (haragam.dev)

A static, self-playing 3D portfolio built with Astro + React Three Fiber. An autopilot camera flies through a real embedding space of the owner's work, attacks and defends its own retrieval, then hands control to the visitor.

## Docs (source of truth)

| Doc                                                     | What it holds                                                                                                                                 |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/last-lap.md`                                      | Everything left before launch (dashboards, Project 3, soundtrack, lighting, reviews, deploy).                                                 |
| `docs/STATUS.md`                                        | **Start here.** Resume point: current phase, pending work, open questions.                                                                    |
| `docs/idea.md`                                          | What we are building and why: positioning, audiences, the visitor journey, content plan, design direction.                                    |
| `docs/technical.md`                                     | How it works: architecture, ML pipeline, security lab, state model, stack, artifacts, budgets.                                                |
| `docs/implementation.md`                                | Phases. Each has Status, Prerequisites, Tasks and a Gate ("Done when"). Work phase by phase.                                                  |
| `docs/content.md`                                       | Inventory of the owner's projects (from GitHub audit) and which ones go on the site.                                                          |
| `docs/decisions.md`                                     | One entry per technical or product decision: date, decision, why, alternatives.                                                               |
| `docs/flow.md`                                          | Entry points and how code and data move. Update when the flow changes.                                                                        |
| `docs/deploy-vercel.md`                                 | Steps to deploy on Vercel and connect the domain.                                                                                             |
| `docs/testing.md`                                       | How the project is tested, manually and automatically.                                                                                        |
| `docs/QUESTIONS.md`                                     | Open questions for the owner. Answers get folded into the docs above.                                                                         |
| `docs/superpowers/specs/2026-12-12-film-site-design.md` | **Approved design for launch (2026-12-12):** film home, `/fly`, film theme site-wide, phones first-class. Supersedes the dots/story/space UI. |
| `trailer/storyboard.md`                                 | Launch trailer: shots, sources, music, how to remake it.                                                                                      |
| `docs/storyboard.html`                                  | Visual storyboard v2 of the autopilot flight (open in a browser).                                                                             |
| `docs/archive/`                                         | Superseded documents. Do not build from them.                                                                                                 |
| `resume/`                                               | Owner's résumé PDFs; source of truth for roles, dates, results, achievements, contact.                                                        |

## Rules for this repo

- Technical choices come from the docs. If the docs are silent or contradict each other, ask.
- Docs change in the same change as the code (see global rules).
- Never claim a metric, result or project detail that is not backed by a real artifact or confirmed by the owner.
- Never commit `.env`. The Web3Forms key lives there as `PUBLIC_WEB3FORMS_KEY`.

## Commands

| Task                | Command                                                                                                                                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install             | `npm ci` · `python -m pip install -r ml/requirements-dev.txt` · `npx playwright install chromium firefox webkit`                                                                                                                             |
| Dev server          | `npm run dev` (http://localhost:4321)                                                                                                                                                                                                        |
| Lint + format check | `npm run lint` (ESLint + Prettier) · fix formatting with `npm run format`                                                                                                                                                                    |
| Typecheck           | `npm run check`                                                                                                                                                                                                                              |
| Unit tests          | `npm test` (Vitest)                                                                                                                                                                                                                          |
| E2E tests           | `npm run test:e2e` (Playwright; builds and previews the site itself)                                                                                                                                                                         |
| ML tests            | `npm run test:ml` (pytest)                                                                                                                                                                                                                   |
| Full gate           | `npm run test:all` (the same command is in `.claude/test-command`)                                                                                                                                                                           |
| Build               | `npm run build` → `dist/`                                                                                                                                                                                                                    |
| ML venv (once)      | `py -3.12 -m venv ml/.venv` · `ml/.venv/Scripts/python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.15.0+cpu` · `ml/.venv/Scripts/python -m pip install -r ml/requirements-embed.txt -r ml/requirements-dev.txt` |
| Film data / encode  | `python film/page_data.py` (then `--check` → `identical`) · `python film/encode.py` (needs the rendered frames; see `film/README.md`)                                                                                                        |
| Rebuild ML data     | `ml/.venv/Scripts/python ml/build_index.py` (then `--check` must print `identical`) → `public/data/`, then `ml/.venv/Scripts/python ml/parity_fixture.py` → `tests/fixtures/parity.json`                                                     |
