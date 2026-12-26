# Open questions for the owner

## Open

From the professional refinement (2026-12-26). The site is already worded safely for each; an answer lets it say more.

1. **Score credit.** The V3 package says it was not made with SonicScript, so the credit now reads "Original adaptive score". Is there evidence for the old credit?
2. **Crescendo résumé line** "Lowered attack success rate to 4 out of 10": the public results are undefended baselines. Correct the résumé, or point to a defended run?
3. **HORIZON film screen** shows a "MOCK" evaluation panel and "alert fired 5 min early". Replacing it needs a new capture and a re-render of that shot.
4. **HORIZON** lead-time, held-out and surprise results: do any exist to publish?
5. **Domain.** Answered 2026-12-27: `haragam.dev`. Left: connect it (`deploy-vercel.md`).
6. **Karigar collaborators.** Was anyone else involved? All public commits are yours.
7. **Individual parts** in HORIZON and Anchor were read from public commits. Correct or extend them.
8. **DRDO.** Is the published description, and the results table, cleared for release?
9. **Recognition categories.** Are The Corporate Glitch and Ctrl Alt Vibe competitions, not hackathons?
10. **APIBlueprint** demo returns 404 and its link is removed. Is there a new address?
11. **AI assistance.** Do you want the case study or README to disclose how AI tools were used?



## Answered (2026-12-10)

| Question | Answer |
|---|---|
| Headline | "I build AI agents. Then I make them hard to break." |
| Site name | **Avyakt** (Sanskrit: the unmanifest, the latent) |
| Domain | `haragam.dev` (owner, 2026-12-27; first planned as `haragam.me`) |
| Flagships | Karigar, GallaSaathi, SonicScript, Crescendo Defence, HORIZON, Anchor |
| Also include | DEEPSIGHT, DropDrive (owner did ideation) |
| Domains | Legal AI: ClauseCraft, JOLLY LLB · Security & Networks: Anchor, HORIZON, Crescendo, NetArchitect · Builds: everything else |
| Client legal app | Not on the site at all |
| `slrai` / `report-generator` | Owner's own project; leave it out |
| Karigar | Integrated into Nonilion |
| Crescendo Defence role | Independent Developer |
| GallaSaathi result | Did not win; show no result |
| `Garvnanda` | Owner's friend and main collaborator; owner led the agentic / AI engineering parts of HORIZON, Jal Drishti, DEEPSIGHT, JOLLY LLB, PromotionGuard |
| Achievements, contact | From the résumé in `resume/` |
| Résumé on site | Both versions; GenAI is the default (chosen by Claude, see `decisions.md`); phone only inside the PDFs |
| Framework | Astro 7 + React 19 islands (Claude's choice under "no loss of performance or smoothness"; Astro 7 was the current stable release) |
| Hosting | Cloudflare Pages, built from GitHub on every push; no laptop needed |
| Freelance CTA | **Work with me** → form → email via Web3Forms; key in `.env` as `PUBLIC_WEB3FORMS_KEY` |
| Repo | This folder; remote `github.com/haragam22/portfolio` is set |
| `gait-paper` | Out of scope (in progress) |
| Sub-agents blocked by the context-mode hook (2026-12-11) | Build Phases 5+ inline; run all phase-reviewer and security-breaker reviews later in one batch. No phase is marked done until its review passes. |
| Security-lab fixtures and judgments (2026-12-11) | Approved as drafted: lab presets agent-security, network-defence, model-internals; relevant: Anchor + Crescendo (agent-security, model-internals), HORIZON (network-defence); 4 untrusted spam fixtures; 1 relevant unverified probe write-up; verified-only filter; k = 5. Source: `content/lab/fixtures.yaml`. |
| Where the story plays (2026-12-11) | `/` becomes the self-playing story (hero = leg 01 in plain HTML; Build/Break split and experience move into the Map and Close legs; Your turn ends on the sandbox). Captions use approved case-study facts only (Crescendo: undefended baseline, never "4 in 10"). |
| Final typography (2026-12-11) | B: Instrument Sans + JetBrains Mono. Type-and-motion sign-off still to come after the owner sees the live site. |
| Crescendo results | Public. Baseline: "4/10" is the undefended baseline figure; repo docs are the source (4/12 in v3, 33–46% across v3/v4). No defended number is published until the repo has one. |
| GallaSaathi role | Solo |
| Flagship drafts | Approved (2026-12-10) |
| Break-side colour | Steel (`--defense`) on the Break side's measured figures now; bone on the Build side |
| Deadline | None |
| Freelance stack | FastAPI, Go, Python, any AI library, React Native, Flutter, Next.js |
