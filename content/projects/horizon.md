---
id: horizon
title: HORIZON
side: break
domain: security-networks
flagship: true
status: prototype
period: 2026, Smart India Hackathon (NTRO PS 26153)
role: AI engineering lead within the team (with Garv Nanda and team)
oneLiner: A network world-model prototype exploring attack risk over a 20-minute forecast horizon.
tags: [network security, world models, intrusion detection, LSTM, mixture density networks, forecasting]
links:
  github: https://github.com/haragam22/HORIZON
  demo: https://horizon-gilt-nine.vercel.app
draft: false
---

## Problem

Intrusion detectors answer one question: is this traffic malicious? A yes can arrive after the attacker is already inside.

## What I built

HORIZON learns how each machine on a network behaves over time. It rolls that behaviour forward 50 times to imagine the next 20 minutes, then scores the imagined futures for danger. It alerts on the forecast, not the observation.

Three things a classifier cannot give you fall out of a model that simulates forward:

- a probability curve over the next 20 minutes, with a separate risk estimate at each step;
- **surprise**: divergence from the forecast, meant to flag behaviour that was absent from training;
- a **counterfactual**: "isolate this host now" vs "do nothing", side by side.

The dashboard (React + Vite) shows the forecast cone, counterfactual, trajectory table, surprise timeline, MITRE overlay, and a real host-communication scene. A FastAPI backend serves the trained model.

## My contribution

I owned the agentic and AI engineering part, in a team with Harasis Singh Lamba, Garv Nanda and Piyush Verma. In the [public repository](https://github.com/haragam22/HORIZON/commits/main), the commits under my name cover the training notebook, the model and prediction code, the FastAPI service and the trained model files.

## Key decisions

- **Model:** LSTM encoder (128 units, 2 layers) with attention pooling over a 20-window history. A mixture-density dynamics head (5 components) predicts a distribution over the next state, and a BCE readout scores it. Platt-calibrated.
- The dynamics objective is trained on next-state likelihood, with no attack labels.
- State is one 10-feature vector per internal host per 60-second window (flows, distinct destinations and ports, new-peer rate, failure ratio, bytes in/out, duration, external ratio).
- Training and serving share one `model.py`/`features.py` contract, so they cannot drift.

## Results

- Data: CIC-IDS2017, five weekday captures.
- In the [recorded metrics](https://github.com/haragam22/HORIZON/blob/main/horizon-api/artifacts/metrics.json), next-state error is lower than a persistence baseline (the next minute looks like this one) on all ten features.
- In one replayed campaign, a port scan escalating to DDoS, the forecast rose from 0.05 to 0.70 before the attack peaked. That is one host, not a measured warning time.

## Limitations

- The 20 minutes are how far the model looks ahead, not how early it warns. Warning time against false alarms has not been measured.
- The held-out weekday, per-class and surprise evaluations are designed but have no published results. The dashboard's evaluation panel shows placeholder figures, labelled `MOCK`.
- Payload-drop attacks have no behavioural precursor in the data, so they are detected at onset, not forecast.
