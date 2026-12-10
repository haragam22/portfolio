# Avyakt — Har Agam Deep Singh's portfolio (haragam.me)

A static, self-playing 3D portfolio built with Astro + React Three Fiber. An autopilot camera flies through a real embedding space of the owner's work, attacks and defends its own retrieval, then hands control to the visitor.

## Docs (source of truth)

| Doc | What it holds |
|---|---|
| `docs/STATUS.md` | **Start here.** Resume point: current phase, pending work, open questions. |
| `docs/idea.md` | What we are building and why: positioning, audiences, the visitor journey, content plan, design direction. |
| `docs/technical.md` | How it works: architecture, ML pipeline, security lab, state model, stack, artifacts, budgets. |
| `docs/implementation.md` | Phases. Each has Status, Prerequisites, Tasks and a Gate ("Done when"). Work phase by phase. |
| `docs/content.md` | Inventory of the owner's projects (from GitHub audit) and which ones go on the site. |
| `docs/decisions.md` | One entry per technical or product decision: date, decision, why, alternatives. |
| `docs/flow.md` | Entry points and how code and data move. Update when the flow changes. |
| `docs/testing.md` | How the project is tested, manually and automatically. |
| `docs/QUESTIONS.md` | Open questions for the owner. Answers get folded into the docs above. |
| `docs/storyboard.html` | Visual storyboard v2 of the autopilot flight (open in a browser). |
| `docs/archive/` | Superseded documents. Do not build from them. |
| `resume/` | Owner's résumé PDFs; source of truth for roles, dates, results, achievements, contact. |

## Rules for this repo

- Technical choices come from the docs. If the docs are silent or contradict each other, ask.
- Docs change in the same change as the code (see global rules).
- Never claim a metric, result or project detail that is not backed by a real artifact or confirmed by the owner.
- Commands (fill in when Phase 1 scaffolds the repo): install `npm ci` · dev `npm run dev` · test `npm test` · lint `npm run lint` · build `npm run build` · ML `python -m pytest ml/tests`.
