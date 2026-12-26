---
id: sonicscript
title: SonicScript
side: build
domain: builds
flagship: true
status: ongoing
period: Jan 2026 – present
role: Independent developer
oneLiner: A domain-specific language for music, with a Python DSP engine and an AI composition agent.
problem: Generated audio cannot be edited, and a studio workstation takes years to learn. Neither treats a track as readable source.
contribution: Independent project. I designed the language and built the compiler, the DSP core and the composition agent.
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

## Architecture

Source passes through a [Lark grammar](https://github.com/haragam22/sonic_script/blob/main/compiler/grammar.lark) and a transpiler, which builds a graph of PySynth nodes. The runner renders each track, sums them, applies the master chain and plays the result. `sonic file.sonic -v` also draws a Mix Report.

## My contribution

Independent developer: language design, compiler, DSP core and composition agent.

## Key decisions

- Music as code: an agent edits text that people can read, rather than opaque audio.
- Integrating **CLAP**, an audio-language foundation model, so the agent can check its output against the prompt and correct itself. This part is in progress.

## Results

The compiler turns the repository's `astroworld.sonic` into a playable bar and a Mix Report. The agent writes SonicScript from a plain-English prompt.

## Limitations

- The CLAP evaluation loop is unfinished, so there is no measured score for how well a track matches its prompt.
- No listening study has been run.
