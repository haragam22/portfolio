---
id: markettrace
title: MarketTrace
side: build
domain: builds
flagship: false
status: prototype
period: Dec 2026 (SVC Buildathon, PS 02)
role: Solo developer
oneLiner: A local-first marketing workspace that follows each ad from delivery evidence to a rollout decision.
tags: [decision support, simulation, optimisation, React, TypeScript, local-first]
links:
  github: https://github.com/haragam22/market-trace
draft: false
---

## Problem

A small brand with a fixed campaign budget sees clicks first and real orders later. Spending on the ad with the most clicks can lose money once returns and late reports come in.

## What I built

A browser workspace for one synthetic brand, Playfield Toys, with seven views: Command Centre, Market Forensics, Parallel Markets, Audience Twin, Creative Studio, Experiment Lab and Decision Trace.

- Every calculation runs in the browser; no credentials, no server.
- Market Forensics compares ads by clicks, retained orders or return rate, with a cutoff date that decides which reports count.
- Parallel Markets puts an equal split, the click leader and an optimised allocation side by side, under cost shocks and budget changes.
- The optimiser searches a ₹1,000 grid within budget and caps, ranks by modelled retained orders and checks up to eight candidates against simulated risk; it may keep money in reserve.
- Decision Trace records each verified plan with its policy checks, cutoff and sources, exportable as JSON.
- An optional local copilot (Ollama, qwen3:0.6b) answers questions; the server checks the IDs it returns and takes the displayed figures from the ledger, not from the model.

## My contribution

Solo: design, numbers engine, interface and evaluation, built in a day for the SVC Buildathon (PS 02).

## Key decisions

- Local-first: the fixture, the numbers engine and the artwork ship with the page, so the demo works offline.
- The model is an assistant, never the source of a number: figures come from the ledger.
- A plan may keep capital in reserve instead of spending all of it when the risk check fails.

## Results

On the synthetic fixture (seed 42, 500 draws) the default plan put ₹65,000 on one ad and kept ₹35,000 in reserve: simulated retained orders 798 / 953 / 1,148 at P10 / P50 / P90, with a 1% conditional violation rate. Eight automated test groups pass. These are results on synthetic data, not a live campaign.

## Limitations

Synthetic data only (one brand, three ads). Audience Twin shows an illustrative mix. Creative Studio uses prepared observations.
