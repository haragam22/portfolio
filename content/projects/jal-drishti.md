---
id: jal-drishti
title: Jal Drishti
side: build
domain: builds
flagship: false
status: prototype
period: 2026 (HackTU 2026)
role: Core AI engine, in a 4-person team
oneLiner: Real-time AI surveillance dashboard that cleans up underwater footage and flags threats live.
tags: [computer vision, YOLOv8, GAN enhancement, real-time, WebSockets, defence]
links:
  github: https://github.com/haragam22/jal-drishti
draft: false
---

## Problem

Underwater video loses colour and contrast with depth, so divers, mines and drones are hard to see, and a detector trained on clear images misses them.

## What I built

A three-part system: a React dashboard, a backend that manages video sources, and a separate ML engine on the GPU.

- Every frame is processed twice: the raw sensor feed and a copy enhanced by FUnIE-GAN plus CLAHE (colour and contrast restored). Both go through detection in one batch.
- A custom-trained YOLOv8-Nano model detects four classes: mine, diver, drone, submarine, with FP16 inference.
- Gatekeeper rules cut false alarms: a confidence threshold per class (diver above 55%, mine and submarine above 40%, drone above 15%), and when a diver and a submarine overlap, the diver wins.
- The dashboard shows raw and enhanced feeds side by side, a Safe / Anomaly / Confirmed-threat state, latency and FPS, and an alert log. Sources: webcam, video file, RTSP or a phone camera.

## My contribution

Built for HackTU 2026 with Harasis Singh Lamba, Sagar Jain and Yogesh Kumar. I built the core AI engine: the YOLO model's training, the enhancement and detection pipeline, and the rules on top of it.

## Key decisions

- Two streams instead of one: raw is better for divers, enhanced is better for mines.
- The ML engine runs as its own process, so the dashboard stays responsive when inference is slow.

## Results

The pipeline held a steady 60 FPS, above its 8–12 FPS design target.

## Limitations

- Limited training data for underwater threats.
- Needs a GPU for real-time speed.
- Not yet tested in real water.
