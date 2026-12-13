---
id: horizon
title: HORIZON
side: break
domain: security-networks
flagship: true
status: prototype
period: 2026, Smart India Hackathon (NTRO PS 26153)
role: AI engineering lead within the team (with Garv Nanda and team)
oneLiner: A world model that forecasts network attacks 20 minutes ahead instead of flagging them after they land.
tags: [network security, world models, intrusion detection, LSTM, mixture density networks, forecasting]
links:
  github: https://github.com/haragam22/HORIZON
  demo: https://horizon-gilt-nine.vercel.app
draft: false
---

## Problem

Intrusion detectors answer one question: is this traffic malicious? By the time they answer yes, the attacker is already inside.

## What I built

HORIZON learns how each machine on a network behaves over time. It rolls that behaviour forward 50 times to imagine the next 20 minutes, then scores the imagined futures for danger. It alerts on the forecast, not the observation.

Three things a classifier cannot give you fall out of a model that simulates forward:

- a probability curve over the next 20 minutes, with measurable warning time;
- **surprise**: divergence from the forecast flags attacks that were absent from training;
- a **counterfactual**: "isolate this host now" vs "do nothing", side by side.

The dashboard (React + Vite) shows the forecast cone, counterfactual, trajectory table, surprise timeline, MITRE overlay, and a real host-communication scene. A FastAPI backend serves the trained model.

## My role

Major role, owning the agentic and AI engineering part, built with Garv Nanda and team.

## Key decisions

- **Model:** LSTM encoder (128 units, 2 layers) with attention pooling over a 20-window history. A mixture-density dynamics head (5 components) predicts a distribution over the next state, and a BCE readout scores it. Platt-calibrated.
- The dynamics objective is trained on next-state likelihood, with no attack labels.
- State is one 10-feature vector per internal host per 60-second window (flows, distinct destinations and ports, new-peer rate, failure ratio, bytes in/out, duration, external ratio).
- Training and serving share one `model.py`/`features.py` contract, so they cannot drift.

## Results

- Data: CIC-IDS2017, five weekday captures, with one weekday held out for the domain-shift test.
- Real lead time on multi-stage campaigns, e.g. a port scan escalating to DDoS, caught as it climbs.

## Limitations

Payload-drop attacks have no behavioural precursor in the data, so they are detected at onset, not forecast. This is stated openly.
