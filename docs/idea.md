# Avyakt — Idea

**Updated:** 2026-12-13 (rewritten for the film site). Approved design: `docs/superpowers/specs/2026-12-12-film-site-design.md`. How it is built: `technical.md`. The dots-era version (embedding map, autopilot, lab) is in `docs/archive/idea-dots.md`.

## 1. One line

A portfolio that is a short film: a first-person flight through three worlds that carry the work (things I build, agents, security), ending on credits drawn from my résumé, and a live version of the same worlds you can fly yourself.

## 2. Positioning

> **I build AI agents. Then I make them hard to break.**

Under the headline: *AI engineer, ML security.* The film climaxes on security (Act III), which is the differentiator; the headline still leads with building.

| Act | World | Projects |
|---|---|---|
| I, Builds | Shallows at dusk | DEEPSIGHT, Jal Drishti, MarketTrace |
| II, Agents | Lunar outpost | Karigar, SonicScript, GallaSaathi |
| III, Security | Night-city heist | Anchor, Crescendo Defence, HORIZON |

Six projects have full write-ups; DEEPSIGHT, Jal Drishti and MarketTrace show a "write-up coming" note until the owner writes them.

## 3. Audiences

| Audience | Needs within | Gets |
|---|---|---|
| Recruiters (GenAI, agents, ML security, AI red-teaming) | 10 s | Name and headline on the first frame; "Download résumé" (ML security version) top-right on every page; the GenAI résumé on About |
| Engineers and reviewers | 2–3 min | Each project's card and write-up: problem, what I built, my role, decisions, measured result or stated limitation |
| Freelance clients | 30 s | Work with me, a one-minute enquiry form |
| Peers | 60 s | Something memorable: the film, and flying the worlds |

## 4. Visitor journey

- **Desktop (motion allowed):** the title card, then scrolling plays the film. Each project gets a close-up with a card (name, one line, Read the write-up); the screen itself links to the write-up, which opens in a drawer. Chapter links jump anywhere; "Skip the film" goes to the credits. After Act III: credits (from the résumé, with thanks), then the actions: Download résumé, Work with me, Fly it yourself, All work.
- **Phones and touch screens:** a 4:3 chapter player with the card below. Next or a swipe plays to the next project and stops; Previous and the chapter list cut straight to a stop; the write-up opens full width.
- **Reduced motion and no JavaScript:** the stills version, with the same content and links and no video.
- **Fly it yourself (`/fly`):** pick a world (download size shown), fly with mouse and keys or touch, Next project glides to each screen, a click, tap or Enter opens its write-up. Phones too slow to keep the frame rate, and browsers without WebGL 2, get the stills.
- **Other pages:** Work (the six projects, filterable, shareable URLs), a page per write-up, About (roles, results, certifications), Work with me, 404.

## 5. Work with me (freelance form)

| Field | Type | Required |
|---|---|---|
| Name | text | yes |
| Email | email | yes |
| Phone or WhatsApp | text | no |
| What do you need? | AI agent or LLM feature, Web app, Mobile app, Backend or API, ML or AI security review, Something else | yes |
| How big is it? | Small fix or feature, MVP, Full product, Ongoing work | yes |
| Timeline | choice | no |
| Budget | ranges | no |
| Describe the project | 20–2,000 characters | yes |

Delivered to the owner's inbox through Web3Forms. Nothing is shown as sent unless the service confirms it; failures offer the email address.

## 6. Content

Inventory: `docs/content.md`. Write-ups: `content/projects/*.md`. Roles, dates, results and contact come only from `resume/` or the owner. Never an invented metric, quote or logo.

## 7. Design direction

The film's language on every page: warm near-black stage, ink, one amber accent (the filled Download résumé action, the current page, focus); the 2.39:1 letterbox as the signature; a Palatino-style serif (Domitian, self-hosted) for display and body and JetBrains Mono for small labels, as in the film's captions. Tokens: `src/styles/tokens.css`. Smoothness is a requirement: 60 FPS while the film scrolls and in `/fly`.

## 8. Non-goals (this release)

The embedding map, steering pad, autopilot story and security lab UI (code kept, not shipped; backlog). Sound. A hosted chatbot. Content reachable only through video or 3D.

## 9. Success

- A recruiter knows who this is in 10 s and has the résumé in one click.
- A visitor who only scrolls sees all nine projects and the credits.
- A phone visitor gets a designed player, not a broken desktop page.
- A client sends a complete enquiry in under a minute.
- Validated by the user simulation (≥ 1,000 users) and the owner's real-device check.
