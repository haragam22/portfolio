# Avyakt — Idea

**Owner:** Har Agam Deep Singh · **Updated:** 2026-12-10 · **Domain:** haragam.me (free .me, to register)

> **Avyakt** (अव्यक्त), Sanskrit: *the unmanifest, the latent.* The site is a map of latent space, so the name says what it is.

> **2026-12-12: the launch site is the film.** The owner replaced the dots (embedding map, autopilot story, lab) with a cinematic film through three worlds, plus `/fly`. Approved design: `docs/superpowers/specs/2026-12-12-film-site-design.md`. Where this document disagrees, the design wins; the full rewrite of this file is a Phase F5 task.

## 1. One line

A portfolio that plays itself: an autopilot camera flies through a real map of my work, shows what I build, attacks its own memory, defends it, and then hands the controls to the visitor.

## 2. Positioning

> **I build AI agents. Then I make them hard to break.**

Under the headline: *Har Agam Deep Singh · AI engineer · ML security.*

Two halves, one person:

| Side | Label on site | Flagships | What it signals |
|---|---|---|---|
| Build | `BUILD` | Karigar, GallaSaathi, White-Box Composer | Ships agent systems and AI products end to end, with real users and real constraints |
| Break | `BREAK` | Anchor, HORIZON, Crescendo Defence | Knows how AI and networked systems fail, and builds the defences |

Security is the **signature moment** of the site (Poison and Defend legs). The headline still leads with *build*.

### Domains (owner's grouping)

| Domain | Projects |
|---|---|
| Security & Networks | Anchor, HORIZON, Crescendo Defence, NetArchitect |
| Legal AI | ClauseCraft AI, JOLLY LLB |
| Builds (dev-side, ambitious ideas) | Karigar, GallaSaathi, White-Box Composer, DEEPSIGHT, DropDrive, Jal Drishti, PromotionGuard, and the rest in `content.md` |

These domains name the regions on the map. Point positions come from the embeddings, not from these labels.

## 3. Audiences

| Audience | Needs within | Gets |
|---|---|---|
| Recruiters (GenAI, agent, ML security, AI red-teaming roles) | 10 s | Name, headline, Résumé one click away (GenAI by default, ML security version beside it) |
| ML / security reviewers | 2–3 min | Real embeddings, the steering equation, a measured poisoning/defence trade-off, Anchor's numbers |
| Freelance clients | 30 s | What I build, the stack, **Work with me** form |
| Founders / peers | 60 s | Something memorable to share (state URLs) |

## 4. Visitor journey

Visual reference: `docs/storyboard.html`. The site **plays itself**: the scene is pinned while the page autoscrolls; scroll position is flight progress.

| # | Leg | Time | What the visitor sees |
|---|---|---|---|
| 01 | Launch | 0:00–0:08 | *I build AI agents. / Then I make them / hard to break.* The space assembles behind it. Work · Résumé · Work with me visible from first paint. |
| 02 | Map | 0:08–0:16 | Wide arc over three regions: Security & Networks, Legal AI, Builds. "Every point is a piece of my work, placed by what it means." |
| 03 | Karigar | 0:16–0:21 | `BUILD · AGENTS` Five agents turn a Hinglish jewellery order into a castable 3D design, inside Nonilion. Winner, INNOVORTEX 4.0. |
| 04 | GallaSaathi | 0:21–0:26 | `BUILD · VOICE AI` Voice-first copilot for kirana shopkeepers; Gemma 4 + LoRA; Hindi, Punjabi, English. |
| 05 | White-Box Composer | 0:26–0:31 | `BUILD · LANGUAGE + AGENT` SonicScript, a compiled language for music, and an agent that writes it from plain English. |
| 06 | Crescendo Defence | 0:31–0:36 | `BREAK · JAILBREAKS` Multi-turn jailbreak defence for Llama-3.2-3B; attack success down to 4 in 10. |
| 07 | HORIZON | 0:36–0:41 | `BREAK · NETWORKS` World model that forecasts attacks 20 minutes ahead from network traffic. SIH 2026, NTRO. |
| 08 | Anchor | 0:41–0:46 | `BREAK · AGENTS` Activation firewall for agents: 127/132 injections caught vs 31/132 for a keyword filter. Winner, Hacktoberfest Hackathon (MLH). |
| 09 | Recall | 0:46–1:00 | "Every agent reads from memory. This is mine." Query `agent security`; ranked list; steering pad moves; equation updates live. |
| 10 | Poison | 1:00–1:08 | Synthetic records appear around the query; two enter the top 5; a real project drops. |
| 11 | Defend | 1:08–1:18 | Provenance filter: contamination falls to zero; one relevant but unverified record is lost too. |
| 12 | Close | 1:18–1:32 | "Let's build something that holds up." Work with me · Résumé · All work. Strip: Recognition (7 hackathon results, DRDO internship) · Works in. |
| → | Your turn | 1:32 → | Autopilot off. Presets, steering pad, lab switch, prompt bar, "Why this?" drawer, optional free flight (desktop: F, WASD). |

**Journey rules**

- Résumé, Work with me and Work are one click away at every moment.
- Pause and Skip are visible from the first second. Any input pauses the autopilot; it resumes after ~4 s idle unless paused.
- Each leg has a URL hash; back works; share URLs capture exact state.
- Reduced motion: no flight, legs crossfade. Mobile: same legs on a 2D map, flight off. No WebGL: the Directory.
- **Two modes only:** Directory (plain list of work) and Space (story, sandbox, inspector and lab are states inside it).

## 5. Work with me (freelance form)

A short form, opened from the Work with me button (a page at `/work-with-me` and a drawer in Space).

| Field | Type | Required |
|---|---|---|
| Name | text | yes |
| Email | email | yes |
| Phone / WhatsApp | text | no |
| What do you need? | choice: AI agent or LLM feature · Web app · Mobile app · Backend / API · ML or AI security review · Something else | yes |
| Extent | choice: Small fix or feature · MVP · Full product · Ongoing work | yes |
| Timeline | choice: ASAP · 1–3 months · Flexible | no |
| Budget | choice ranges, optional | no |
| Describe the project | textarea, 20–2000 chars | yes |

Submissions are delivered to the owner's inbox through Web3Forms. Success and error states are written in plain language; nothing is claimed as sent unless the service confirms it.

## 6. Content plan

Full inventory and tiers: `docs/content.md`.

- **6 flagships** (3 Build, 3 Break) with full case studies and a stop in the flight.
- **Featured projects** with short case studies, shown in the Directory and as labelled points.
- **Supporting records** to give the map real density. Never invented.
- **About:** SSPL, DRDO applied AI internship; MAIT B.Tech CSE (2024–2028); hackathon results; certifications. Source of truth: `resume/`.
- Every case study answers: problem, what I built, my role (team projects say so), key decisions, measured result or stated limitation, links.
- **Out of scope:** the private client app (owner's call), `gait-paper` (in progress).

## 7. Design direction

**Current (2026-12-12, built in F1):** the film's language on every page. Warm near-black stage, ink `#ede7dd`, dim `#a8a093`, one amber accent `#ffd08a` (the filled "Download résumé" action, current page, focus); the 2.39:1 letterbox (home title, page-head bands between black bars, thinner on phones); Domitian (a Palatino design, self-hosted) for display and body, JetBrains Mono for small labels and data, as the film's captions. Tokens: `src/styles/tokens.css`. Spec §5.1.

*Previously (dots site, superseded):* reference storyboard v2.

- **Feel:** a research instrument. Calm, precise, dense with real numbers. Premium through restraint.
- **Colour:** graphite ground; bone for points and text; white only for the query; oxide red only for contamination; steel only for defence.
- **UI:** hairline borders, square corners, crop marks, live telemetry, spaced capitals, tabular digits. No pills, glows, shadows or emoji.
- **Motion:** one thing moves at a time; camera never cuts or stops; text fades and rises 6 px; nothing pulses, bounces or flashes; long ease-out (600–900 ms).
- **Smoothness is a requirement**, not a polish item: 60 FPS on the reference laptop, no jank on first scroll (`technical.md` §10).

## 8. Non-goals

A real shell; a hosted chatbot; a production security product; a game; claims that toy experiments prove real-world security; content reachable only through 3D or the prompt; the private client app.

## 9. Success

- A recruiter knows who I am in 10 s and reaches the right résumé in one click.
- A visitor who does nothing sees six flagships and a real retrieval failure with its defence within ~80 s.
- An ML reviewer can trace any score on screen to real embeddings and the steering equation.
- A freelance client can send a complete enquiry in under a minute.
- Validated with real reviewers and the user-simulation phase.
