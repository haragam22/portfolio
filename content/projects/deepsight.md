---
id: deepsight
title: DEEPSIGHT
side: build
domain: builds
flagship: false
status: prototype
period: 2026 (Smart India Hackathon, PS 26057)
role: AI engineering, in a 4-person team
oneLiner: Side-scan sonar review console that flags man-made debris on the seabed.
tags: [sonar, YOLO, geodesy, FastAPI, React]
links:
  github: https://github.com/haragam22/DEEPSIGHT
draft: false
---

## Problem

Survey vessels record hours of side-scan sonar. Finding man-made debris in it by eye is slow, and a flag is useless to a cleanup crew without a position they can sail to and an honest idea of how far off it may be.

## What I built

A sonar survey review console for Smart India Hackathon problem 26057 (MoES / NIOT). An operator loads a raw `.XTF` survey and the app replays it as it was recorded: the waterfall scrolls, the vessel track draws on a map, and a YOLO detector flags man-made objects live.

For every target it reports a latitude and longitude, an error radius (how big the search circle really needs to be), the object's real size in metres, a class and a confidence. The output is a prioritised worklist and a JSON or CSV report.

- Backend: FastAPI, XTF parsing, the sonar geometry and error budget, YOLO detection, the report engine.
- Frontend: React and Vite, a Leaflet map, WebSocket waterfall playback.

## My contribution

Built with Harasis Singh Lamba, Garv Nanda and Piyush Verma. I owned the AI engineering.

## Key decisions

- Every target carries its own error budget: far range on a straight line gives a tight circle, near nadir on a turn a wide one.
- Circles on the map, not pins: a pin implies a precision the sonar does not have.

## Limitations

- No detection numbers yet, and the hackathon result is still pending.
- No sonar demo data ships with the repository, so the console needs a real survey to show anything.
