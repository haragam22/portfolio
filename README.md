<div align="center">

# AVYAKT / अव्यक्त

**What if a portfolio was a film?**

A cinematic engineering portfolio by Har Agam Deep Singh.

[Experience Avyakt](https://portfolio-ooqd.onrender.com/) · [Explore the work](https://portfolio-ooqd.onrender.com/work) · [Read the making of Avyakt](https://medium.com/@haragam.22/what-if-a-portfolio-was-a-film-cd112717a403)

</div>

![Avyakt opening scene: a ship reflected in the shallows at dusk](docs/avyakt/hero.webp)

> I build AI agents. Then I make them hard to break.

**Avyakt** is Sanskrit for the unmanifest: what exists before it takes shape.

This project explores a different way of presenting engineering work. Rather than making a conventional landing page with a collection of project cards, Avyakt places the work inside a scroll-driven cinematic narrative, with three distinct worlds, an adaptive musical score and an optional live 3D exploration mode.

The film is one entry point, not a requirement. A separate content-first directory makes projects, technical write-ups and contact information directly accessible.

## Experience

| Entry point                                                      | Purpose                                                                 |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [The film](https://portfolio-ooqd.onrender.com/)                 | Explore the cinematic sequence, chapter navigation and project reveals. |
| [Work](https://portfolio-ooqd.onrender.com/work)                 | Browse, search and filter the project catalogue.                        |
| [Fly](https://portfolio-ooqd.onrender.com/fly)                   | Explore the three live worlds on a WebGL 2-capable browser.             |
| [About](https://portfolio-ooqd.onrender.com/about)               | Experience, education, awards and résumé variants.                      |
| [Work with me](https://portfolio-ooqd.onrender.com/work-with-me) | Project and collaboration enquiries.                                    |

For the cinematic experience, a desktop browser and headphones are recommended. Sound is optional.

## Three acts, three worlds

### I — Builds

![Act I: ship and project screens in the shallows](docs/avyakt/builds.webp)

An expansive landscape, warm light and a ship establish the first act: exploration and construction.

Featured work: DEEPSIGHT, Jal Drishti and MarketTrace.

### II — Agents

![Act II: lunar surface, Earth overhead and project displays](docs/avyakt/agents.webp)

The journey moves into a lunar environment as the projects shift toward intelligent systems, orchestration and musical computation.

Featured work: Karigar, SonicScript and GallaSaathi.

### III — Security

![Act III: rain and red light outside the entrance to the night city](docs/avyakt/security.webp)

The final environment changes the mood from exploration to confrontation: understanding how intelligent systems fail and how to make them more robust.

Featured work: Anchor, Crescendo Defence and HORIZON.

## Behind the scenes

A fixed-duration film assumes that the audience follows a predetermined timeline. On the web, visitors can stop, reverse, jump between chapters or leave at any point. The engineering challenge is to keep the experience coherent despite that freedom.

The visual sequence, project identity, navigation and audio state need to remain aligned. In-world project screens connect to technical write-ups, while the standalone Work directory offers a faster path for readers who do not want the film.

The following is a conceptual map of those responsibilities, rather than a source-tree or runtime dependency graph:

```mermaid
flowchart TD
    A[Visitor] --> B[Cinematic experience]
    A --> C[Work and case studies]
    A --> D[Fly mode]
    B --> E[Active chapter and project]
    E --> F[Visual sequence and project reveal]
    E --> G[Adaptive audio scene]
    F --> C
    G --> H[Looping audio and gain transitions]
    D --> I{WebGL 2 available?}
    I -->|Yes| J[Live world exploration]
    I -->|No| K[Static world previews]
    J --> C
    K --> C
```

## Adaptive score

A conventional background track has a fixed running time. An interactive portfolio does not. The Adaptive Score V3 package addresses this by dividing the music into five scene-specific loops and a short, unpitched transition effect.

| Scene   | Movement           |  Loop | Musical direction                       |
| ------- | ------------------ | ----: | --------------------------------------- |
| Opening | The Unmanifest     |  12 s | Mystery and anticipation                |
| Act I   | Beyond the Horizon | 9.6 s | Orchestral exploration                  |
| Act II  | Into the Void      |  12 s | Electronic science-fiction atmosphere   |
| Act III | Security           |   8 s | Brass-led tension and galloping strings |
| Closing | What Remains       |  12 s | Reflective piano and orchestration      |

![Actual Act III MIDI piano roll: nine tracks over four bars at 120 BPM](docs/avyakt/act3-piano-roll.png)

_Act III piano roll rendered directly from the V3 source MIDI. Each instrument lane uses its own pitch range._

V3 uses MIDI arrangements rendered with a sampled General MIDI orchestra. It contains 44.1 kHz stereo PCM audio assets, MIDI source material, rendering scripts, a framework-independent Web Audio controller and a standalone test demo.

### Audio state and transitions

The controller is designed to follow the active scene rather than the elapsed duration of the film. It decodes and caches buffers, loops the active cue, manages gain envelopes and rejects outdated asynchronous scene requests.

```js
// Example integration from the Adaptive Score V3 package.
import { AvyaktAudio } from './audio-controller.mjs';

const score = new AvyaktAudio('/audio/', 0.55);

// Start from an explicit user gesture.
await score.start('opening');
score.preload().catch(console.warn);

// Trigger only when the visual scene changes.
await score.setScene('act1');
```

Rapid navigation introduces a race condition: an earlier audio load might complete after the visitor has selected a later scene. The controller uses a request identifier to reject stale results:

```js
const ticket = ++this.request;
if (name === this.scene) return;
const buffer = await this.load(name);
if (ticket !== this.request) return;
```

The V3 transition uses a 180 ms incoming offset when another voice is active, approximately 553 ms for the outgoing fade and 670 ms for the incoming fade after its start. A quiet unpitched sweep softens the overlap. This is a cinematic crossfade, not beat-matched mixing; arbitrary scene changes cannot guarantee harmonic or rhythmic alignment.

The code above documents the supplied V3 score package. Its integration and timing should be checked against the deployed version when changing the website.

For a fuller explanation, read [What If a Portfolio Was a Film?](https://medium.com/@haragam.22/what-if-a-portfolio-was-a-film-cd112717a403).

## Beyond the film

### Fly it yourself

![Avyakt Fly page with three selectable worlds](docs/avyakt/fly.webp)

The three worlds can also be explored independently on supported browsers. Select a world, then use the mouse or drag to steer, WASD or arrow keys to move, Space and Shift to rise or sink, and N to move to the next project. Enter or a click on a project screen opens its write-up; Escape releases mouse control.

When live rendering is unavailable, static previews and project links provide an alternative path.

### Terminal

![Terminal help command and available commands](docs/avyakt/terminal.webp)

The terminal is an optional navigation surface, not a prerequisite for using the website.

| Command          | Action                  |
| ---------------- | ----------------------- |
| `help`           | Show available commands |
| `whoami`         | Short introduction      |
| `work`           | Browse projects         |
| `open <project>` | Open a case study       |
| `resume [genai]` | Access a résumé variant |
| `contact`        | Find contact links      |
| `hire`           | Open the enquiry page   |
| `search <words>` | Find matching projects  |
| `clear`          | Clear the terminal      |

## Engineering work

![Work directory with search, filters and flagship projects](docs/avyakt/work.webp)

The content-first catalogue includes 25 projects at the time of the launch article. Its flagship work includes:

- [Anchor](https://portfolio-ooqd.onrender.com/work/anchor) — Activation-level prompt injection detection for AI agents, with internal and external benchmark results and documented limitations.
- [Karigar](https://portfolio-ooqd.onrender.com/work/karigar) — A five-agent jewellery design system that combines LLM orchestration with deterministic geometry and constraint solving.
- [SonicScript](https://portfolio-ooqd.onrender.com/work/sonicscript) — A compiled music language, Python DSP core and natural-language composition agent.

The visual presentation is not a substitute for evidence. Individual write-ups distinguish experimental results, limitations and planned work.

## Design and engineering principles

- **Two paths to the same work:** an immersive film and direct, searchable content.
- **Visitor-controlled pacing:** chapter navigation and optional exploration instead of a compulsory linear film.
- **Sound by consent:** an adaptive score that remains optional.
- **Progressive access:** static previews when live WebGL rendering is unavailable.
- **Evidence over spectacle:** technical case studies retain limitations and negative results.

## Tools and credits

The live experience credits Blender, free CC0 models and skies from [Poly Haven](https://polyhaven.com/), and Earth imagery from [NASA's Blue Marble](https://visibleearth.nasa.gov/collection/1484/blue-marble). The adaptive audio work uses MIDI arrangements and the Web Audio API.

Thanks to the teammates, seniors, Byte Society, Team Research Nexus and everyone acknowledged in the film's credits.

## What's next

Refining chapter transitions, validating performance on real GPU and mobile devices, improving accessibility and strengthening the evaluation evidence in the flagship case studies. Runtime frame rates and Core Web Vitals are not claimed here without measured results.

## Read the story

[**What If a Portfolio Was a Film? — The making of Avyakt**](https://medium.com/@haragam.22/what-if-a-portfolio-was-a-film-cd112717a403)

A deeper look at the creative direction, interactive storytelling, musical arrangements, asynchronous audio state and engineering trade-offs behind the experience.

---

**Har Agam Deep Singh** · AI engineering · ML security · CSE '28

[Portfolio](https://portfolio-ooqd.onrender.com/) · [GitHub](https://github.com/haragam22) · [LinkedIn](https://www.linkedin.com/in/haragam-deep-singh/) · [Email](mailto:haragam.22@gmail.com)
