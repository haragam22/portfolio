---
id: avyakt
title: Avyakt
side: build
domain: builds
flagship: false
status: published
period: Dec 2026
role: Independent developer
oneLiner: An experiment in cinematic web engineering. Three film environments, scroll-controlled storytelling, live 3D and an adaptive score.
tags: [Astro, TypeScript, Blender, Three.js, Web Audio, accessibility, interactive storytelling]
links:
  github: https://github.com/haragam22/portfolio
  demo: https://portfolio-ooqd.onrender.com/
demoLabel: Live experience
draft: false
---

## Problem

A film runs at its own pace. A website visitor stops, goes back, skips ahead or leaves. I wanted a portfolio with the feeling of a film that still works for someone who has thirty seconds and one question.

## What I built

The work sits in three places: a ship in the shallows (Builds), a lunar outpost (Agents) and a night city (Security). Scrolling moves the camera through them. Nine projects appear on screens inside the worlds, and each screen opens its write-up in a drawer.

The same content has two faster routes. The Work directory lists every project with search and filters, and each case study has its own page. A small terminal under the credits does the same by keyboard.

## My contribution

Independent developer. I set the concept and direction, and built the film pipeline and the site. The 3D models and skies are free CC0 assets from Poly Haven, and the Earth imagery comes from NASA's Blue Marble.

## Architecture

- **Film pipeline.** Python scripts build the three acts in Blender. A second step encodes the frames for desktop and phones, and exports each project screen's position in every frame.
- **Site.** Astro renders every page as static HTML from one Markdown collection. TypeScript is added only where a page needs it.
- **Timeline.** Scroll position maps to a film time. The page seeks the video and reads the frame that is really on screen, so outlines, links and project cards follow the picture and not the scrollbar.
- **Phones.** Visitors get a normal page first. A button opens a separate 4:3 version of the film, played one project at a time.
- **Fly.** The same three worlds run live in Three.js, with lighting baked in Blender. A world downloads only when someone picks it.
- **Score.** Five loops, one for each act plus an opening and a closing. A single Web Audio controller crossfades when the scene changes, in either direction. A late download for an old scene is dropped.

## Key decisions

- Video for the film and live 3D for Fly. Video keeps the authored light and camera on any laptop; live 3D gives control to visitors who want it.
- Sound only after a clear yes. Nothing audio-related downloads before that.
- The route to the work never waits for the film. The first screen links straight to it, and choosing it cancels the film's downloads.
- The page underneath is complete. Without JavaScript, or with reduced motion, visitors read stills and the same write-ups. Without WebGL 2, Fly shows stills with every project link.

## Results

The site is live with nine film projects, three explorable worlds and a directory of the rest. Vitest covers the timeline, layout and score logic. Playwright runs the film, phone player, drawers, filters and Fly fallback in a real browser, and Axe checks each page for accessibility faults.

One early measurement changed the design. A blurred glow behind the film made 24% of frames slow while scrolling. Drawing it on a tiny canvas instead brought that to 0.4%, with the same look.

## Lessons

- State is harder than motion. Picture, card, links, music and the current chapter have to agree while the visitor jumps around.
- A slow connection is a design case. Chapters show a still while their act downloads.
- An impressive first screen can hide the facts a reader came for. Later releases moved role, availability and evidence forward.

## Limitations

- The desktop film is about 22 MB, downloaded in full for smooth seeking.
- Fly depends on the visitor's graphics hardware.
- Phone behaviour is tested by emulation. Physical devices and headphones need checks by hand.

## Further reading

[What If a Portfolio Was a Film?](https://medium.com/@haragam.22/what-if-a-portfolio-was-a-film-cd112717a403) tells the longer story.
