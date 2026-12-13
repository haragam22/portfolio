---
id: sonicscript
title: SonicScript
side: build
domain: builds
flagship: true
status: ongoing
period: Jan 2026 – present
role: Independent developer
oneLiner: A compiled language for music on a pure-Python DSP core, and an LLM agent that writes playable tracks from plain English.
tags: [programming languages, DSL, audio DSP, LLM agents, CLAP, generative music]
links:
  github: https://github.com/haragam22/sonic_script
draft: false
---

## Problem

Music tools are either black-box generators you can't edit, or DAWs that need years of practice. Neither lets you treat a track like code: readable, versioned, and editable by people and agents.

## What I built

Two layers and an agent:

- **PySynth**, a pure-Python modular DSP core: oscillators, filters, 10 ms-accurate synthesis, real-time effect chains.
- **SonicScript**, a declarative language on top of it:
  - reusable sound graphs with left-to-right signal pipes;
  - track blocks and a 1/16-note sequencer grid with accents and ghost notes;
  - `euclidean(hits, steps)` rhythms;
  - a master bus.
- **Production features:**
  - MPC-style swing and micro-timing humanisation;
  - granular textures;
  - transient-based beat slicing.
- **An LLM agent** that writes playable SonicScript from a plain-English prompt.

## My role

Independent developer.

## Key decisions

- Music as code: an agent edits text that people can read, rather than opaque audio.
- Integrating **CLAP**, an audio-language foundation model, so the agent can check its output against the prompt and correct itself.

## Results

Plain English in, playable track out. CLAP self-checking is in progress.
