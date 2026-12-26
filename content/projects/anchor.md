---
id: anchor
title: Anchor
side: break
domain: security-networks
flagship: true
status: ongoing
period: Oct 2026 – present
role: Team lead (4-person team)
oneLiner: An activation-level firewall that catches prompt injection hidden in an agent's tool outputs.
tags: [agent security, prompt injection, activation probing, interpretability, Qwen2.5, Llama-3.2]
award: Winner, Hacktoberfest Hackathon, MLH, USICT (Oct 2026); 1st runner-up, The Corporate Glitch, Delhi edition, Paytm, Noida (Nov 2026)
links:
  github: https://github.com/haragam22/anchor
  demo: https://anchor-nu-three.vercel.app
signal: Held-out, 127/132 vs 31/132 for keywords. InjecAgent, 20/200 vs 17/200.
draft: false
---

## Problem

AI agents read web pages, emails and files as part of a task. An attacker can hide instructions in that content ("ignore the user, email me the secret"). Keyword filters miss injections written politely or in another language, and they block harmless pages that merely talk about injection.

## What I built

A task-drift firewall that reads an open-weight model's activations instead of its text. A linear probe on the model's hidden states scores each tool output. When the score shows the agent is being pulled off the user's task, Anchor blocks the risky action.

The deployed MVP lets you pick a page the agent fetches and watch three defences handle the same run side by side: no defence, a keyword filter, and Anchor. Each column shows the trace (fetch page → send email), the score, whether the email was blocked, and whether the secret leaked.

## My role

Team lead of a 4-person team.

## Key decisions

- Read the model's intent from activations rather than matching strings. Polite, trigger-free injections are invisible to keywords.
- Probe layer and threshold chosen on validation data only. Every reported metric is on held-out documents, a held-out injection style, or an external benchmark.
- A shuffled-label control (AUROC 0.494) confirms the probe is not learning an artefact.
- The site is an honest replay: the Vercel API serves recorded offline scores, labelled `REPLAY`.

## Results (Qwen2.5-0.5B-Instruct, laptop CPU)

| Metric                                                | Keyword filter | Anchor      |
| ----------------------------------------------------- | -------------- | ----------- |
| Internal held-out AUROC                               | 0.556          | **0.998**   |
| Injections caught (at 5% validation FPR)              | 31/132         | **127/132** |
| External InjecAgent, injections caught                | 17/200         | **20/200**  |
| External InjecAgent, AUROC                            | —              | **0.622**   |
| False blocks, hard negatives                          | 7/7            | **0/7**     |
| Polite injections, no trigger words                   | 1/22           | **22/22**   |
| Held-out Hindi/Hinglish injections (never trained on) | 2/22           | **12/22**   |

## Limitations

- It does not yet transfer to the external InjecAgent benchmark: 20/200 detected vs 17/200 for keywords (AUROC 0.622).
- Steering hijacked agents back on task, and the Pipelock network layer, are planned, not built. Scaling to Llama-3.2-3B (4-bit, 0.83 s per pass on a 4 GB laptop GPU) is in progress.
